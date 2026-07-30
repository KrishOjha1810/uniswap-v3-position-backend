import { describe, test, expect } from "@jest/globals";
import {
  isValidAddress,
  isValidBlockchain,
  validateRequest,
  withTimeout,
} from "./validation.js";

describe("Validation Utils", () => {
  describe("isValidAddress", () => {
    test("accepts valid Ethereum address", () => {
      expect(isValidAddress("YOUR_WALLET_ADDRESS")).toBe(
        true
      );
      expect(isValidAddress("0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14")).toBe(
        true
      );
      expect(isValidAddress("0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238")).toBe(
        true
      );
    });

    test("rejects invalid addresses", () => {
      expect(isValidAddress("0x123")).toBe(false);
      expect(isValidAddress("334c6231204905402c37910fa20d06d6f7b5b522")).toBe(
        false
      );
      expect(isValidAddress("0xGGGG976782d46CC05630D1f6eBAb18b2324d6B14")).toBe(
        false
      );
      expect(isValidAddress("")).toBe(false);
      expect(isValidAddress("not an address")).toBe(false);
    });

    test("is case insensitive", () => {
      expect(isValidAddress("0xFFF9976782D46CC05630D1F6EBAB18B2324D6B14")).toBe(
        true
      );
    });
  });

  describe("isValidBlockchain", () => {
    test("accepts valid blockchain names", () => {
      expect(isValidBlockchain("mainnet")).toBe(true);
      expect(isValidBlockchain("sepolia")).toBe(true);
    });

    test("rejects invalid blockchain names", () => {
      expect(isValidBlockchain("ethereum")).toBe(false);
      expect(isValidBlockchain("polygon")).toBe(false);
      expect(isValidBlockchain("MAINNET")).toBe(false);
      expect(isValidBlockchain("")).toBe(false);
    });
  });

  describe("validateRequest", () => {
    test("passes for valid blockchain and address", () => {
      expect(() =>
        validateRequest("sepolia", "YOUR_WALLET_ADDRESS")
      ).not.toThrow();
    });

    test("throws for invalid blockchain", () => {
      expect(() =>
        validateRequest(
          "ethereum",
          "YOUR_WALLET_ADDRESS"
        )
      ).toThrow("Invalid blockchain");
    });

    test("throws for invalid address", () => {
      expect(() => validateRequest("sepolia", "0x123")).toThrow(
        "Invalid Ethereum address"
      );
    });

    test("throws for both invalid", () => {
      expect(() => validateRequest("polygon", "not-an-address")).toThrow();
    });
  });
  describe("validateTimeoutRejects", () => {
    test('withTimeout rejects after timeout', async () => {
        const slowPromise = new Promise((resolve) => setTimeout(() => resolve('done'), 5000));
        
        await expect(
            withTimeout(slowPromise, 1000, 'Test operation')
        ).rejects.toThrow('Test operation timed out after 1000ms');
    });
    
    test('withTimeout resolves if operation completes in time', async () => {
        const fastPromise = Promise.resolve('success');
        
        const result = await withTimeout(fastPromise, 5000, 'Test operation');
        expect(result).toBe('success');
    });
});
});