import type { Request, Response } from "express";
import { uniswapService } from "../services/uniswap.service.js";
import { handleControllerError } from '../utils/errors.js';
import {
  validateRequest,
  isValidAddress,
  validatePositiveAmount,
  isInsufficientFundsError,
  isBlockchainError,
} from "../utils/validation.js";
import type { Blockchain } from "../types/index.js";

export async function getNfts(req: Request, res: Response) {
  try {
    const { blockchain, address } = req.params;
    validateRequest(blockchain as string, address as string);

    const nfts = await uniswapService.getNfts(
      blockchain as Blockchain,
      address as string
    );

    res.json({
      blockchain,
      walletAddress: address,
      count: nfts.length,
      nfts,
    });
  } catch (error) {
    handleControllerError(error, res);
  }
}

export async function getPositions(req: Request, res: Response) {
  try {
    const { blockchain, address } = req.params;
    validateRequest(blockchain as string, address as string);

    const positions = await uniswapService.getPositions(
      blockchain as Blockchain,
      address as string
    );

    res.json({
      blockchain,
      walletAddress: address,
      count: positions.length,
      positions,
    });
  } catch (error) {
    handleControllerError(error, res);
  }
}

export async function createPosition(req: Request, res: Response) {
  try {
    const {
      blockchain,
      walletAddress,
      privateKey,
      token0,
      token1,
      feeTier,
      minPrice,
      maxPrice,
      amountToken0,
      amountToken1,
    } = req.body;

    // Validate inputs
    if (
      !blockchain ||
      !walletAddress ||
      !privateKey ||
      !token0 ||
      !token1 ||
      !feeTier ||
      !minPrice ||
      !maxPrice ||
      !amountToken0 ||
      !amountToken1
    ) {
      return res.status(400).json({ error: "Missing required parameters" });
    }

    if (
      !isValidAddress(token0) ||
      !isValidAddress(token1) ||
      !isValidAddress(walletAddress)
    ) {
      return res.status(400).json({ error: "Invalid address format" });
    }

    validatePositiveAmount(amountToken0, "amountToken0");
    validatePositiveAmount(amountToken1, "amountToken1");

    const result = await uniswapService.createPosition(
      blockchain as Blockchain,
      privateKey,
      {
        token0,
        token1,
        feeTier,
        minPrice,
        maxPrice,
        amountToken0,
        amountToken1,
        recipient: walletAddress,
      }
    );

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
      handleControllerError(error, res);
  }
}

export async function closePosition(req: Request, res: Response) {
  try {
    const { nftId } = req.params;
    const { blockchain, walletAddress, privateKey } = req.query;

    if (!blockchain || !walletAddress || !privateKey) {
      return res
        .status(400)
        .json({
          error:
            "Missing required query parameters: blockchain, walletAddress, privateKey",
        });
    }

    if (!isValidAddress(walletAddress as string)) {
      return res.status(400).json({ error: "Invalid wallet address" });
    }

    // No amount validation required when closing a position; ensure nftId is present
    if (!nftId) {
      return res.status(400).json({ error: "Missing nftId parameter" });
    }

    const result = await uniswapService.closePosition(
      blockchain as Blockchain,
      privateKey as string,
      {
        tokenId: nftId as string,
        recipient: walletAddress as string,
      }
    );

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleControllerError(error, res);
  }
}

export async function getPoolInfo(req: Request, res: Response) {
  try {
    const { blockchain, token0, token1, feeTier } = req.query;

    if (!blockchain || !token0 || !token1 || !feeTier) {
      return res.status(400).json({ error: "Missing required parameters" });
    }

    const poolInfo = await uniswapService.getPoolInfo(
      blockchain as Blockchain,
      token0 as string,
      token1 as string,
      Number(feeTier)
    );

    res.json(poolInfo);
  } catch (error) {
    handleControllerError(error, res);
  }
}
