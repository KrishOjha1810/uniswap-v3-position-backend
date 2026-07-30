import {
  describe,
  test,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";
import { tokenService } from "./token.service.js";
import * as web3ServiceModule from "./web3.service.js";
import { getNetworkConfig } from "../config/blockchain.config.js";
import type { Blockchain } from "../types/index.js";

describe("TokenService", () => {
  const blockchain: Blockchain = "sepolia";
  const walletAddress = "YOUR_WALLET_ADDRESS";

  let getTokenBalanceSpy: jest.SpiedFunction<
    typeof web3ServiceModule.web3Service.getTokenBalance
  >;

  beforeEach(() => {
    getTokenBalanceSpy = jest
      .spyOn(web3ServiceModule.web3Service, "getTokenBalance")
      .mockResolvedValue("123.45");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("returns balances for all configured tokens", async () => {
    const config = getNetworkConfig(blockchain);
    const result = await tokenService.getTokenBalances(
      blockchain,
      walletAddress
    );

    expect(result).toHaveLength(Object.keys(config.tokens).length);

    for (const tokenBalance of result) {
      expect(tokenBalance.symbol).toBeDefined();
      expect(tokenBalance.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(tokenBalance.balance).toBe("123.45");
      expect(typeof tokenBalance.decimals).toBe("number");
    }

    expect(getTokenBalanceSpy).toHaveBeenCalledTimes(
      Object.keys(config.tokens).length
    );
    for (const [, tokenConfig] of Object.entries(config.tokens)) {
      expect(getTokenBalanceSpy).toHaveBeenCalledWith(
        blockchain,
        tokenConfig.address,
        walletAddress,
        tokenConfig.decimals
      );
    }
  });
  test("formats balances correctly for different decimals", async () => {
    const config = getNetworkConfig(blockchain);

    // Mock to return different values based on which token
    getTokenBalanceSpy.mockImplementation(
      async (bc, tokenAddr, wallet, decimals) => {
        // USDC address on sepolia
        if (
          tokenAddr.toLowerCase() ===
          "0x1c7d4b196cb0c7b01d743fbc6116a902379c7238".toLowerCase()
        ) {
          return "9.480314"; // USDC with 6 decimals
        }
        // WETH address on sepolia
        if (
          tokenAddr.toLowerCase() ===
          "0xfff9976782d46cc05630d1f6ebab18b2324d6b14".toLowerCase()
        ) {
          return "0.000757759"; // WETH with 18 decimals
        }
        return "0";
      }
    );

    const result = await tokenService.getTokenBalances(
      blockchain,
      walletAddress
    );

    // Find tokens by symbol (order-independent)
    const usdc = result.find((t) => t.symbol === "USDC");
    const weth = result.find((t) => t.symbol === "WETH");

    expect(usdc).toBeDefined();
    expect(weth).toBeDefined();

    // Verify USDC formatting (6 decimals)
    expect(usdc!.decimals).toBe(6);
    expect(usdc!.balance).toBe("9.480314");

    // Verify WETH formatting (18 decimals)
    expect(weth!.decimals).toBe(18);
    expect(weth!.balance).toBe("0.000757759");
  });
});
