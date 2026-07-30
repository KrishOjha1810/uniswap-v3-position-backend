import { web3Service } from './web3.service.js';
import { getNetworkConfig } from '../config/blockchain.config.js';
import type { Blockchain, TokenBalance } from '../types/index.js';
import { parseBlockchainError, NotFoundError } from '../utils/errors.js';

class TokenService {
  async getTokenBalances(
    blockchain: Blockchain,
    walletAddress: string
  ): Promise<TokenBalance[]> {
    const config = getNetworkConfig(blockchain);

    // Query all tokens in parallel
    const balancePromises = Object.entries(config.tokens).map(
      async ([key, tokenConfig]) => {
        const balance = await web3Service.getTokenBalance(
          blockchain,
          tokenConfig.address,
          walletAddress,
          tokenConfig.decimals
        );
        return {
          symbol: tokenConfig.symbol,
          address: tokenConfig.address,
          balance,
          decimals: tokenConfig.decimals,
        };
      }
    );

    return await Promise.all(balancePromises);
  }
}

export const tokenService = new TokenService(); 