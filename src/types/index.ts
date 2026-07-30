export type Blockchain = 'mainnet' | 'sepolia';

export interface TokenConfig {
  address: string;
  symbol: string;
  decimals: number;
}

export interface NetworkConfig {
  rpcUrl: string;
  positionManager: string;
  factory: string;
  tokens: Record<string, TokenConfig>;
}

export interface TokenBalance {
  symbol: string;
  address: string;
  balance: string;
  decimals: number;
}

export interface UniswapNft {
  nftId: string;
  token0: string;
  token1: string;
  fee: number;
  tickLower: number;
  tickUpper: number;
}

export type UniswapPosition = {
  nftId: string;
  token0: string;
  token1: string;
  fee: number;
  tickLower: number;
  tickUpper: number;
  liquidity: string;
  tokensOwed0: string;  
  tokensOwed1: string;
  amountToken0: string;  // derived current token0 balance (human-readable)
  amountToken1: string;  // derived current token1 balance (human-readable)
  feesToken0: string;    // derived fee amount in token0 (human-readable)
  feesToken1: string;    // derived fee amount in token1 (human-readable)
};

