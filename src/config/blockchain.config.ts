import 'dotenv/config';
import type { NetworkConfig, Blockchain } from '../types/index.js';
import process from 'process';

const networks: Record<Blockchain, NetworkConfig> = {
  mainnet: {
    rpcUrl: process.env.MAINNET_RPC_URL!,
    positionManager: '0xC36442b4a4522E871399CD717aBDD847Ab11FE88',
    factory: '0x1F98431c8aD98523631AE4a59f267346ea31F984',
    tokens: {
      weth: {
        address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
        symbol: 'WETH',
        decimals: 18,
      },
      usdc: {
        address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        symbol: 'USDC',
        decimals: 6,
      },
      dai: {
        address: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
        symbol: 'DAI',
        decimals: 18,
      },
    },
  },
  sepolia: {
    rpcUrl: process.env.SEPOLIA_RPC_URL!,
    positionManager: '0x1238536071E1c677A632429e3655c799b22cDA52',
    factory: '0x0227628f3F023bb0B980b67D528571c95c6DaC1c',
    tokens: {
      weth: {
        address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
        symbol: 'WETH',
        decimals: 18,
      },
      usdc: {
        address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
        symbol: 'USDC',
        decimals: 6,
      },
      dai: {
        address: '0x68194a729C2450ad26072b3D33ADaCbcef39D574',
        symbol: 'DAI',
        decimals: 18,
      },
      link: {
        address: '0x779877A7B0D9E8603169DdbD7836e478b4624789',
        symbol: 'LINK',
        decimals: 18,
      },
    },
  },
};

export function getNetworkConfig(blockchain: Blockchain): NetworkConfig {
  const config = networks[blockchain];
  if (!config) {
    throw new Error(`Unknown blockchain: ${blockchain}`);
  }
  return config;
}
