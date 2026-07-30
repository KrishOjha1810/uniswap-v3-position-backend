import { describe, test, expect } from '@jest/globals';
import { getNetworkConfig } from './blockchain.config.js';

describe('Blockchain Config', () => {
  test('returns mainnet config', () => {
    const config = getNetworkConfig('mainnet');
    expect(config).toBeDefined();
    expect(config.rpcUrl).toBeDefined();
    expect(config.positionManager).toMatch(/^0x[a-fA-F0-9]{40}$/);
    expect(config.tokens).toBeDefined();
  });

  test('returns sepolia config', () => {
    const config = getNetworkConfig('sepolia');
    expect(config).toBeDefined();
    expect(config.rpcUrl).toBeDefined();
    expect(config.positionManager).toBe('0x1238536071E1c677A632429e3655c799b22cDA52');
  });

  test('sepolia has correct token addresses', () => {
    const config = getNetworkConfig('sepolia');
    expect(config.tokens.weth).toBeDefined();
    expect(config.tokens.usdc).toBeDefined();
    expect(config.tokens.dai).toBeDefined();
    expect(config.tokens.link).toBeDefined();
    
    expect(config.tokens.weth!.decimals).toBe(18);
    expect(config.tokens.usdc!.decimals).toBe(6);
  });

  test('throws for invalid blockchain', () => {
    expect(() => getNetworkConfig('invalid' as any)).toThrow('Unknown blockchain');
  });
});
