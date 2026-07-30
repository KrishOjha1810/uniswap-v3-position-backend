// @ts-nocheck
import { describe, test, expect } from "@jest/globals";
import request from "supertest";

// Use the running server on port 8080
const api = request("http://localhost:8080");

const blockchain = "sepolia";
const walletAddress = "YOUR_WALLET_ADDRESS";

describe("BalanceController (integration)", () => {
  test("GET /v1/balance/tokens returns token balances for valid request", async () => {
    const res = await api
      .get("/v1/balance/tokens")
      .query({ blockchain, walletAddress })
      .expect(200);

    expect(res.body.blockchain).toBe(blockchain);
    expect(res.body.walletAddress).toBe(walletAddress);
    expect(Array.isArray(res.body.tokens)).toBe(true);

    // Basic shape check on first token if present
    if (res.body.tokens.length > 0) {
      const t = res.body.tokens[0];
      expect(typeof t.symbol).toBe("string");
      expect(t.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(typeof t.balance).toBe("string");
      expect(typeof t.decimals).toBe("number");
    }
  });

  test("GET /v1/balance/tokens without params returns 400", async () => {
    const res = await api.get("/v1/balance/tokens").expect(400);

    expect(res.body).toHaveProperty("error");
    expect(typeof res.body.error).toBe("string");
  });
  test("GET /v1/balance/tokens with invalid address returns 400", async () => {
    const res = await api
      .get("/v1/balance/tokens")
      .query({ blockchain, walletAddress: "not-an-address" })
      .expect(400);

    expect(res.body.error).toContain("Invalid Ethereum address");
  });

  test("GET /v1/balance/tokens with invalid blockchain returns 400", async () => {
    const res = await api
      .get("/v1/balance/tokens")
      .query({ blockchain: "polygon", walletAddress })
      .expect(400);

    expect(res.body.error).toContain("Invalid blockchain");
  });
});
