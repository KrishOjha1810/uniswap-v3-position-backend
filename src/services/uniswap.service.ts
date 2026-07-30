import { web3Service } from "./web3.service.js";
import { parseUnits, MaxUint256, Contract, formatUnits } from "ethers";
import {
  parseBlockchainError,
  NotFoundError,
  ValidationError,
  BlockchainError,
} from "../utils/errors.js";
import { getNetworkConfig } from "../config/blockchain.config.js";
import type {
  Blockchain,
  UniswapNft,
  UniswapPosition,
} from "../types/index.js";
import {
  roundTickToSpacing,
  validateTickRange,
  priceToTick,
  tickToPrice,
} from "../utils/tick-math.js";
import { withTimeout } from "../utils/validation.js";

const POOL_ABI = [
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)",
  "function token0() view returns (address)",
  "function token1() view returns (address)",
];

const MaxUint128 = 340282366920938463463374607431768211455n;
class UniswapService {
  // Calculates how much token0 and token1 the position currently represents
  private calculateAmountsFromLiquidity(
    liquidity: bigint,
    tickLower: number,
    tickUpper: number,
    currentTick: number
  ): { amount0: string; amount1: string } {
    if (liquidity === 0n) {
      return { amount0: "0", amount1: "0" };
    }

    const L = Number(liquidity);
    const priceLower = tickToPrice(tickLower);
    const priceUpper = tickToPrice(tickUpper);
    const priceCurrent = tickToPrice(currentTick);

    const sqrtPa = Math.sqrt(priceLower);
    const sqrtPb = Math.sqrt(priceUpper);
    const sqrtP = Math.sqrt(priceCurrent);

    let amount0 = 0;
    let amount1 = 0;

    if (priceCurrent <= priceLower) {
      // All in token0
      amount0 = (L * (sqrtPb - sqrtPa)) / (sqrtPa * sqrtPb);
      amount1 = 0;
    } else if (priceCurrent >= priceUpper) {
      // All in token1
      amount0 = 0;
      amount1 = L * (sqrtPb - sqrtPa);
    } else {
      // In-range: mix of token0 and token1
      amount0 = (L * (sqrtPb - sqrtP)) / (sqrtP * sqrtPb);
      amount1 = L * (sqrtP - sqrtPa);
    }

    // Simple formatting; can be refined with token decimals if needed
    return {
      amount0: amount0.toString(),
      amount1: amount1.toString(),
    };
  }

  async getPositionIds(
    blockchain: Blockchain,
    walletAddress: string
  ): Promise<string[]> {
    const contract = web3Service.getPositionManagerContract(blockchain);
    if (
      !contract ||
      typeof contract.balanceOf !== "function" ||
      typeof contract.tokenOfOwnerByIndex !== "function"
    ) {
      throw new Error(
        "PositionManager contract or required methods (balanceOf, tokenOfOwnerByIndex) are undefined"
      );
    }
    const balance = await contract.balanceOf(walletAddress);
    const positionIds: string[] = [];

    // Narrow the tokenOfOwnerByIndex method for TypeScript and bind to the contract
    const tokenOfOwnerByIndex = contract.tokenOfOwnerByIndex.bind(contract) as (
      owner: string,
      index: number
    ) => Promise<any>;

    for (let i = 0; i < Number(balance); i++) {
      const tokenId = await tokenOfOwnerByIndex(walletAddress, i);
      positionIds.push(tokenId.toString());
    }

    return positionIds;
  }

  async getPositions(
    blockchain: Blockchain,
    walletAddress: string
  ): Promise<UniswapPosition[]> {
    const contract = web3Service.getPositionManagerContract(blockchain);
    const positionIds = await this.getPositionIds(blockchain, walletAddress);
    const positions: UniswapPosition[] = [];

    const config = getNetworkConfig(blockchain);

    // Build quick address → decimals map from config
    const decimalsByAddress: Record<string, number> = {};
    for (const token of Object.values(config.tokens)) {
      decimalsByAddress[token.address.toLowerCase()] = token.decimals;
    }

    // Cache poolInfo by pool key to avoid redundant RPC calls
    const poolInfoCache: Record<
      string,
      {
        currentPrice: number;
        currentTick: number;
        token0: string;
        token1: string;
      }
    > = {};

    // Ensure contract and positions method exist
    if (!contract || typeof contract.positions !== "function") {
      throw new Error(
        "PositionManager contract or 'positions' method is undefined"
      );
    }

    // Narrow the positions method for TypeScript and bind to the contract
    const getPosition = contract.positions.bind(contract) as (
      tokenId: string
    ) => Promise<any>;

    // Fetch all position structs in parallel
    const positionPromises = positionIds.map((tokenId) => getPosition(tokenId));
    const positionStructs = await Promise.all(positionPromises);

    // Process each position with cached pool info
    for (let i = 0; i < positionIds.length; i++) {
      const tokenId = positionIds[i];
      const position = positionStructs[i];

      try {
        // Build cache key for this pool
        const poolKey = `${position.token0.toLowerCase()}-${position.token1.toLowerCase()}-${
          position.fee
        }`;

        // Get or fetch poolInfo with timeout
        if (!poolInfoCache[poolKey]) {
          poolInfoCache[poolKey] = await withTimeout(
            this.getPoolInfo(
              blockchain,
              position.token0,
              position.token1,
              Number(position.fee)
            ),
            10000,
            `Pool info fetch for ${poolKey}`
          );
        }
        const poolInfo = poolInfoCache[poolKey];

        const liquidityBigInt =
          typeof position.liquidity === "bigint"
            ? position.liquidity
            : BigInt(position.liquidity.toString());

        const { amount0, amount1 } = this.calculateAmountsFromLiquidity(
          liquidityBigInt,
          Number(position.tickLower),
          Number(position.tickUpper),
          poolInfo.currentTick
        );

        // Get decimals for each token from config
        const decimals0 =
          decimalsByAddress[position.token0.toLowerCase()] ?? 18;
        const decimals1 =
          decimalsByAddress[position.token1.toLowerCase()] ?? 18;

        const tokensOwed0BigInt =
          typeof position.tokensOwed0 === "bigint"
            ? position.tokensOwed0
            : BigInt(position.tokensOwed0.toString());
        const tokensOwed1BigInt =
          typeof position.tokensOwed1 === "bigint"
            ? position.tokensOwed1
            : BigInt(position.tokensOwed1.toString());

        const feesToken0 = formatUnits(tokensOwed0BigInt, decimals0);
        const feesToken1 = formatUnits(tokensOwed1BigInt, decimals1);

        positions.push({
          nftId: tokenId,
          token0: position.token0,
          token1: position.token1,
          fee: Number(position.fee),
          tickLower: Number(position.tickLower),
          tickUpper: Number(position.tickUpper),
          liquidity: position.liquidity.toString(),
          tokensOwed0: position.tokensOwed0.toString(),
          tokensOwed1: position.tokensOwed1.toString(),
          amountToken0: amount0,
          amountToken1: amount1,
          feesToken0,
          feesToken1,
        });
      } catch (error) {
        console.error(`Error fetching position ${tokenId}:`, error);
      }
    }

    return positions;
  }

  async getNfts(
    blockchain: Blockchain,
    walletAddress: string
  ): Promise<UniswapNft[]> {
    const positions = await this.getPositions(blockchain, walletAddress);
    return positions.map((p) => ({
      nftId: p.nftId,
      token0: p.token0,
      token1: p.token1,
      fee: p.fee,
      tickLower: p.tickLower,
      tickUpper: p.tickUpper,
    }));
  }

  async createPosition(
    blockchain: Blockchain,
    privateKey: string,
    params: {
      token0: string;
      token1: string;
      feeTier: number;
      minPrice: number;
      maxPrice: number;
      amountToken0: string;
      amountToken1: string;
      recipient: string;
    }
  ): Promise<{
    tokenId: string;
    txHash: string;
    liquidity: string;
    amount0: string;
    amount1: string;
  }> {
    const config = getNetworkConfig(blockchain);

    // Ensure token0 < token1 (lexicographic order)
    let { token0, token1, amountToken0, amountToken1 } = params;
    if (token0.toLowerCase() > token1.toLowerCase()) {
      [token0, token1] = [token1, token0];
      [amountToken0, amountToken1] = [amountToken1, amountToken0];
    }

    // Convert prices to ticks
    const tickLower = roundTickToSpacing(
      priceToTick(params.minPrice),
      params.feeTier
    );
    const tickUpper = roundTickToSpacing(
      priceToTick(params.maxPrice),
      params.feeTier
    );

    // Validate ticks
    validateTickRange(tickLower, tickUpper, params.feeTier);

    // Get token decimals (assume 18 for simplicity, or query from contracts)
    const amount0Desired = parseUnits(amountToken0, 18);
    const amount1Desired = parseUnits(amountToken1, 18);

    // Slippage protection
    const amount0Min = 0n;
    const amount1Min = 0n;

    // Approve tokens
    await web3Service.ensureTokenApproval(
      blockchain,
      token0,
      params.recipient,
      config.positionManager,
      amount0Desired,
      privateKey
    );

    await web3Service.ensureTokenApproval(
      blockchain,
      token1,
      params.recipient,
      config.positionManager,
      amount1Desired,
      privateKey
    );

    // Prepare mint params
    const deadline = Math.floor(Date.now() / 1000) + 1200; // 20 minutes
    const mintParams = {
      token0,
      token1,
      fee: params.feeTier,
      tickLower,
      tickUpper,
      amount0Desired,
      amount1Desired,
      amount0Min,
      amount1Min,
      recipient: params.recipient,
      deadline,
    };

    // Execute mint
    const contract = web3Service.getPositionManagerContractWithSigner(
      blockchain,
      privateKey
    );

    if (!contract || typeof contract.mint !== "function") {
      throw new Error(
        "PositionManager contract with signer or 'mint' method is undefined"
      );
    }

    let tx;
    let receipt;
    try {
      tx = await contract.mint(mintParams);
      receipt = await withTimeout(
        tx.wait(),
        60000, // 60 second timeout for tx confirmation
        "Mint transaction confirmation"
      );
    } catch (error) {
      throw parseBlockchainError(error);
    }

    // Parse IncreaseLiquidity event to extract actual tokenId and amounts
    let tokenId = "unknown";
    let actualLiquidity = "0";
    let actualAmount0 = amountToken0;
    let actualAmount1 = amountToken1;

    try {
      // IncreaseLiquidity event signature: IncreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)
      const increaseLiquidityTopic =
        "0x3067048beee31b25b2f1681f88dac838c8bba36af25bfb2b7cf7473a5847e35f";

      for (const log of receipt.logs) {
        if (log.topics[0] === increaseLiquidityTopic) {
          // tokenId is the first indexed parameter (topics[1])
          tokenId = BigInt(log.topics[1]).toString();

          // Manually decode the data field: liquidity (uint128), amount0 (uint256), amount1 (uint256)
          // Data is 96 bytes: 16 bytes (uint128) + 32 bytes (uint256) + 32 bytes (uint256)
          // But ethers pads uint128 to 32 bytes, so it's: 32 + 32 + 32 = 96 bytes total
          if (log.data && log.data.length >= 194) {
            // 0x + 96 bytes * 2 hex chars = 194 chars
            const dataWithoutPrefix = log.data.slice(2);

            // First 32 bytes: liquidity (uint128 padded to uint256)
            const liquidityHex = "0x" + dataWithoutPrefix.slice(0, 64);
            actualLiquidity = BigInt(liquidityHex).toString();

            // Next 32 bytes: amount0
            const amount0Hex = "0x" + dataWithoutPrefix.slice(64, 128);
            actualAmount0 = BigInt(amount0Hex).toString();

            // Last 32 bytes: amount1
            const amount1Hex = "0x" + dataWithoutPrefix.slice(128, 192);
            actualAmount1 = BigInt(amount1Hex).toString();
          }
          break;
        }
      }
    } catch (parseError) {
      console.warn(
        "Failed to parse IncreaseLiquidity event, returning fallback values:",
        parseError
      );
    }

    return {
      tokenId,
      txHash: receipt.hash,
      liquidity: actualLiquidity,
      amount0: actualAmount0,
      amount1: actualAmount1,
    };
  }

  // Close position (decrease liquidity + collect)
  async closePosition(
    blockchain: Blockchain,
    privateKey: string,
    params: {
      tokenId: string;
      recipient: string;
    }
  ): Promise<{ txHash: string; amount0: string; amount1: string }> {
    const contract = web3Service.getPositionManagerContractWithSigner(
      blockchain,
      privateKey
    );

    if (!contract || typeof contract.positions !== "function") {
      throw new Error(
        "PositionManager contract with signer or 'positions' method is undefined"
      );
    }

    // Get position to find liquidity amount
    let position;
    try {
      position = await contract.positions(params.tokenId);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.toLowerCase().includes("invalid")
      ) {
        throw new NotFoundError("Position", params.tokenId);
      }
      throw parseBlockchainError(error);
    }

    const liquidity = position.liquidity;
    // Normalize liquidity for a safe zero check (handles BigNumber or bigint)
    const liquidityBigInt =
      typeof liquidity === "bigint" ? liquidity : BigInt(liquidity.toString());

    if (liquidityBigInt === 0n) {
      throw new ValidationError(`Position ${params.tokenId} has no liquidity`);
    }

    // Decrease liquidity to 0
    const deadline = Math.floor(Date.now() / 1000) + 1200;
    const decreaseParams = {
      tokenId: params.tokenId,
      liquidity,
      amount0Min: 0,
      amount1Min: 0,
      deadline,
    };

    // Ensure decreaseLiquidity method exists and narrow its type
    if (typeof contract.decreaseLiquidity !== "function") {
      throw new Error(
        "PositionManager contract with signer or 'decreaseLiquidity' method is undefined"
      );
    }
    const decreaseLiquidity = contract.decreaseLiquidity.bind(contract) as (
      params: any
    ) => Promise<any>;

    let decreaseTx;
    try {
      decreaseTx = await decreaseLiquidity(decreaseParams);
      await withTimeout(
        decreaseTx.wait(),
        60000,
        "Decrease liquidity confirmation"
      );
    } catch (error) {
      throw parseBlockchainError(error);
    }

    console.log(`Liquidity decreased: ${decreaseTx.hash}`);

    // Collect tokens
    const collectParams = {
      tokenId: params.tokenId,
      recipient: params.recipient,
      amount0Max: MaxUint128,
      amount1Max: MaxUint128,
    };

    // Ensure collect method exists and narrow its type
    if (typeof contract.collect !== "function") {
      throw new Error(
        "PositionManager contract with signer or 'collect' method is undefined"
      );
    }
    const collect = contract.collect.bind(contract) as (
      params: any
    ) => Promise<any>;

    let collectTx;
    let collectReceipt;
    try {
      collectTx = await collect(collectParams);
      collectReceipt = await withTimeout(
        collectTx.wait(),
        60000,
        "Collect tokens confirmation"
      );
    } catch (error) {
      throw parseBlockchainError(error);
    }

    return {
      txHash: collectReceipt.hash,
      amount0: "0", // Would parse from events
      amount1: "0",
    };
  }

  async getPoolInfo(
    blockchain: Blockchain,
    token0: string,
    token1: string,
    feeTier: number
  ): Promise<{
    currentPrice: number;
    currentTick: number;
    token0: string;
    token1: string;
  }> {
    // Ensure correct token order
    if (token0.toLowerCase() > token1.toLowerCase()) {
      [token0, token1] = [token1, token0];
    }

    // Compute pool address (simplified - you'd normally use factory.getPool)
    // For now, we'll get it from factory
    const config = getNetworkConfig(blockchain);
    const provider = web3Service.getProvider(blockchain);

    const factoryAbi = [
      "function getPool(address tokenA, address tokenB, uint24 fee) view returns (address pool)",
    ];
    const factory = new Contract(config.factory, factoryAbi, provider);

    if (typeof factory.getPool !== "function") {
      throw new Error("'getPool' method is undefined on factory contract");
    }
    const getPool = factory.getPool.bind(factory) as (
      tokenA: string,
      tokenB: string,
      fee: number
    ) => Promise<string>;
    let poolAddress;
    try {
      poolAddress = await getPool(token0, token1, feeTier);
    } catch (error) {
      throw parseBlockchainError(error);
    }

    if (poolAddress === "0x0000000000000000000000000000000000000000") {
      throw new NotFoundError("Pool", `${token0}/${token1}/${feeTier}`);
    }

    if (poolAddress === "0x0000000000000000000000000000000000000000") {
      throw new Error("Pool does not exist");
    }

    const pool = new Contract(poolAddress, POOL_ABI, provider);
    if (typeof pool.slot0 !== "function") {
      throw new Error("'slot0' method is undefined on pool contract");
    }
    const getSlot0 = pool.slot0.bind(pool) as () => Promise<any>;
    let slot0;
    try {
      slot0 = await getSlot0();
    } catch (error) {
      throw parseBlockchainError(error);
    }

    const currentTick = Number(slot0.tick);
    const currentPrice = tickToPrice(currentTick);

    return {
      currentPrice,
      currentTick,
      token0,
      token1,
    };
  }
}

export const uniswapService = new UniswapService();
