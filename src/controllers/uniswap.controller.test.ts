// @ts-nocheck
import { describe, test, expect } from '@jest/globals';
import request from 'supertest';

// Hit the real running server on port 8080
const api = request('http://localhost:8080');

const blockchain = 'sepolia';
const walletAddress = 'YOUR_WALLET_ADDRESS';

describe('UniswapController (integration)', () => {
  describe('GET /v1/uniswap/nfts/:blockchain/:address', () => {
    test('returns NFT list for valid request', async () => {
      const res = await api
        .get(`/v1/uniswap/nfts/${blockchain}/${walletAddress}`)
        .expect(200);

      expect(res.body.blockchain).toBe(blockchain);
      expect(res.body.walletAddress).toBe(walletAddress);
      expect(typeof res.body.count).toBe('number');
      expect(Array.isArray(res.body.nfts)).toBe(true);

      if (res.body.nfts.length > 0) {
        const nft = res.body.nfts[0];
        expect(nft).toHaveProperty('nftId');
        expect(nft).toHaveProperty('token0');
        expect(nft).toHaveProperty('token1');
      }
    });
  });

  describe('GET /v1/uniswap/positions/:blockchain/:address', () => {
    test('returns detailed positions for valid request', async () => {
      const res = await api
        .get(`/v1/uniswap/positions/${blockchain}/${walletAddress}`)
        .expect(200);

      expect(res.body.blockchain).toBe(blockchain);
      expect(res.body.walletAddress).toBe(walletAddress);
      expect(typeof res.body.count).toBe('number');
      expect(Array.isArray(res.body.positions)).toBe(true);

      if (res.body.positions.length > 0) {
        const pos = res.body.positions[0];
        expect(pos).toHaveProperty('nftId');
        expect(pos).toHaveProperty('token0');
        expect(pos).toHaveProperty('token1');
        expect(pos).toHaveProperty('liquidity');
      }
    });
  });

  describe('GET /v1/uniswap/pool-info', () => {
    test('returns pool info for LINK/WETH pair', async () => {
      const linkAddress = '0x779877A7B0D9E8603169DdbD7836e478b4624789';
      const wethAddress = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';

      const res = await api
        .get('/v1/uniswap/pool-info')
        .query({
          blockchain,
          token0: linkAddress,
          token1: wethAddress,
          feeTier: 10000,
        })
        .expect(200);

      expect(res.body.token0.toLowerCase()).toBe(linkAddress.toLowerCase());
      expect(res.body.token1.toLowerCase()).toBe(wethAddress.toLowerCase());
      expect(typeof res.body.currentPrice).toBe('number');
      expect(typeof res.body.currentTick).toBe('number');
    });
  });
});
