// @ts-nocheck
import {
  describe,
  test,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";
import { uniswapService } from "./uniswap.service.js";
import * as web3ServiceModule from "./web3.service.js";
import { getNetworkConfig } from "../config/blockchain.config.js";
import type { Blockchain } from "../types/index.js";

describe("UniswapService", () => {
  const blockchain: Blockchain = "sepolia";
  const walletAddress = "YOUR_WALLET_ADDRESS";

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("getPositions & getNfts", () => {
    beforeEach(() => {
      // Mock getPoolInfo to avoid real RPC calls
      jest.spyOn(uniswapService, "getPoolInfo").mockResolvedValue({
        currentPrice: 1.5,
        currentTick: 181961,
        token0: "0xToken0",
        token1: "0xToken1",
      });

      const fakeContract = {
        balanceOf: jest.fn().mockResolvedValue(2n),
        tokenOfOwnerByIndex: jest
          .fn()
          .mockResolvedValueOnce(212858n)
          .mockResolvedValueOnce(213791n),
        positions: jest
          .fn()
          .mockResolvedValueOnce({
            token0: "0xToken0",
            token1: "0xToken1",
            fee: 10000,
            tickLower: -60000,
            tickUpper: 60000,
            liquidity: 1000n,
            feeGrowthInside0LastX128: 0n,
            feeGrowthInside1LastX128: 0n,
            tokensOwed0: 0n,
            tokensOwed1: 0n,
          })
          .mockResolvedValueOnce({
            token0: "0xToken0",
            token1: "0xToken1",
            fee: 10000,
            tickLower: -60000,
            tickUpper: 60000,
            liquidity: 2000n,
            feeGrowthInside0LastX128: 0n,
            feeGrowthInside1LastX128: 0n,
            tokensOwed0: 0n,
            tokensOwed1: 0n,
          }),
      };

      jest
        .spyOn(web3ServiceModule.web3Service, "getPositionManagerContract")
        .mockReturnValue(fakeContract as any);
    });

    test("getPositions returns detailed positions", async () => {
      const positions = await uniswapService.getPositions(
        blockchain,
        walletAddress
      );

      expect(positions).toHaveLength(2);
      expect(positions[0].nftId).toBe("212858");
      expect(positions[0].token0).toBe("0xToken0");
      expect(positions[0].liquidity).toBe("1000");
      expect(positions[1].nftId).toBe("213791");
      expect(positions[1].liquidity).toBe("2000");
    });

    test("getNfts returns simplified NFT data", async () => {
      const nfts = await uniswapService.getNfts(blockchain, walletAddress);

      expect(nfts).toHaveLength(2);
      expect(nfts[0].nftId).toBe("212858");
      expect(nfts[0].token0).toBe("0xToken0");
      expect(nfts[0]).not.toHaveProperty("liquidity");
    });
  });

  describe("createPosition", () => {
    test("calls approvals and mint and returns txHash", async () => {
      const config = getNetworkConfig(blockchain);

      // Mock token contracts for decimals()
      const fakeTokenContract = {
        decimals: jest.fn().mockResolvedValue(18),
      };
      jest
        .spyOn(web3ServiceModule.web3Service, "getTokenContract")
        .mockReturnValue(fakeTokenContract as any);

      // Spy on ensureTokenApproval
      const ensureApprovalSpy = jest
        .spyOn(web3ServiceModule.web3Service, "ensureTokenApproval")
        .mockResolvedValue();

      // Mock position manager with signer for mint()
      const mintFn = jest.fn().mockResolvedValue({
        hash: "0xminttx",
        wait: jest.fn().mockResolvedValue({ hash: "0xminttx" }),
      });

      jest
        .spyOn(
          web3ServiceModule.web3Service,
          "getPositionManagerContractWithSigner"
        )
        .mockReturnValue({ mint: mintFn } as any);

      const result = await uniswapService.createPosition(
        blockchain,
        "0xPRIVATE_KEY",
        {
          token0: config.tokens.link.address,
          token1: config.tokens.weth.address,
          feeTier: 10000,
          minPrice: 0.0001,
          maxPrice: 1.0,
          amountToken0: "1.0",
          amountToken1: "0.005",
          recipient: walletAddress,
        }
      );

      // Result shape
      expect(result.txHash).toBe("0xminttx");
      expect(result.amount0).toBe("1.0");
      expect(result.amount1).toBe("0.005");

      // Two approvals (token0 + token1)
      expect(ensureApprovalSpy).toHaveBeenCalledTimes(2);

      // Mint called once with expected structure
      expect(mintFn).toHaveBeenCalledTimes(1);
      const mintArg = mintFn.mock.calls[0][0];
      expect(mintArg.token0).toBe(config.tokens.link.address);
      expect(mintArg.token1).toBe(config.tokens.weth.address);
      expect(mintArg.fee).toBe(10000);
      expect(typeof mintArg.tickLower).toBe("number");
      expect(typeof mintArg.tickUpper).toBe("number");
    });
  });

  describe("closePosition", () => {
    test("decreases liquidity to zero and collects tokens", async () => {
      const positionId = "213813";

      const decreaseLiquidityFn = jest.fn().mockResolvedValue({
        hash: "0xdecrease",
        wait: jest.fn().mockResolvedValue({ hash: "0xdecrease" }),
      });

      const collectFn = jest.fn().mockResolvedValue({
        hash: "0xcollect",
        wait: jest.fn().mockResolvedValue({ hash: "0xcollect" }),
      });

      const fakeContractWithSigner = {
        positions: jest.fn().mockResolvedValue({
          liquidity: 1000n,
          token0: "0xToken0",
          token1: "0xToken1",
          fee: 10000,
          tickLower: -60000,
          tickUpper: 60000,
          feeGrowthInside0LastX128: 0n,
          feeGrowthInside1LastX128: 0n,
          tokensOwed0: 0n,
          tokensOwed1: 0n,
        }),
        decreaseLiquidity: decreaseLiquidityFn,
        collect: collectFn,
      };

      jest
        .spyOn(
          web3ServiceModule.web3Service,
          "getPositionManagerContractWithSigner"
        )
        .mockReturnValue(fakeContractWithSigner as any);

      const result = await uniswapService.closePosition(
        blockchain,
        "0xPRIVATE_KEY",
        {
          tokenId: positionId,
          recipient: walletAddress,
        }
      );

      expect(result.txHash).toBe("0xcollect");

      // Should read position first
      expect(fakeContractWithSigner.positions).toHaveBeenCalledWith(positionId);

      // Should call decreaseLiquidity then collect
      expect(decreaseLiquidityFn).toHaveBeenCalledTimes(1);
      expect(collectFn).toHaveBeenCalledTimes(1);
    });

    test("throws when position has no liquidity", async () => {
      const fakeContractWithSigner = {
        positions: jest.fn().mockResolvedValue({
          liquidity: 0n,
        }),
      };

      jest
        .spyOn(
          web3ServiceModule.web3Service,
          "getPositionManagerContractWithSigner"
        )
        .mockReturnValue(fakeContractWithSigner as any);

      await expect(
        uniswapService.closePosition(blockchain, "0xPRIVATE_KEY", {
          tokenId: "999",
          recipient: walletAddress,
        })
      ).rejects.toThrow("has no liquidity");
    });
  });
});
