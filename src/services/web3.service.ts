import { JsonRpcProvider, Contract, formatUnits, Wallet, parseUnits } from 'ethers';
import { getNetworkConfig } from '../config/blockchain.config.js';
import { parseBlockchainError } from '../utils/errors.js';
import type { Blockchain } from '../types/index.js';

const ERC20_ABI = [
  'function balanceOf(address account) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
];

const POSITION_MANAGER_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)',
  'function positions(uint256 tokenId) view returns (uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)',
  'function mint(tuple(address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline) params) payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function decreaseLiquidity(tuple(uint256 tokenId, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline) params) payable returns (uint256 amount0, uint256 amount1)',
  'function collect(tuple(uint256 tokenId, address recipient, uint128 amount0Max, uint128 amount1Max) params) payable returns (uint256 amount0, uint256 amount1)',
];

class Web3Service {
  private providers: Map<string, JsonRpcProvider> = new Map();

  getProvider(blockchain: Blockchain): JsonRpcProvider {
    if (!this.providers.has(blockchain)) {
      const config = getNetworkConfig(blockchain);
      this.providers.set(blockchain, new JsonRpcProvider(config.rpcUrl));
    }
    return this.providers.get(blockchain)!;
  }

  getSigner(blockchain: Blockchain, privateKey: string): Wallet {
    const provider = this.getProvider(blockchain);
    return new Wallet(privateKey, provider);
  }

  getTokenContract(blockchain: Blockchain, tokenAddress: string): Contract {
    const provider = this.getProvider(blockchain);
    return new Contract(tokenAddress, ERC20_ABI, provider);
  }

  getTokenContractWithSigner(blockchain: Blockchain, tokenAddress: string, privateKey: string): Contract {
    const signer = this.getSigner(blockchain, privateKey);
    return new Contract(tokenAddress, ERC20_ABI, signer);
  }

  getPositionManagerContract(blockchain: Blockchain): Contract {
    const provider = this.getProvider(blockchain);
    const config = getNetworkConfig(blockchain);
    return new Contract(config.positionManager, POSITION_MANAGER_ABI, provider);
  }

  getPositionManagerContractWithSigner(blockchain: Blockchain, privateKey: string): Contract {
    const signer = this.getSigner(blockchain, privateKey);
    const config = getNetworkConfig(blockchain);
    return new Contract(config.positionManager, POSITION_MANAGER_ABI, signer);
  }

  async getTokenBalance(
    blockchain: Blockchain,
    tokenAddress: string,
    walletAddress: string,
    decimals: number
  ): Promise<string> {
    try {
      const contract = this.getTokenContract(blockchain, tokenAddress);
      const balance = await contract.balanceOf(walletAddress);
      return formatUnits(balance, decimals);
    } catch (error) {
      console.error(`Error fetching balance for ${tokenAddress}:`, error);
      throw parseBlockchainError(error);
    }
  }

  async ensureTokenApproval(
    blockchain: Blockchain,
    tokenAddress: string,
    ownerAddress: string,
    spenderAddress: string,
    amount: bigint,
    privateKey: string
  ): Promise<void> {
    const contract = this.getTokenContractWithSigner(blockchain, tokenAddress, privateKey);
    
    // Check current allowance
    const allowance = await contract.allowance(ownerAddress, spenderAddress);
    
    if (allowance < amount) {
      console.log(`Approving ${tokenAddress} for ${spenderAddress}...`);
      try {
        const tx = await contract.approve(spenderAddress, amount);
        await tx.wait();
        console.log(`Approval confirmed: ${tx.hash}`);
      } catch (error) {
        throw parseBlockchainError(error);
      }
    } else {
      console.log(`Token ${tokenAddress} already approved`);
    }
  }
}

export const web3Service = new Web3Service();
