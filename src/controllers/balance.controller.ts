import type { Request, Response } from 'express';
import { tokenService } from '../services/token.service.js';
import { validateRequest } from '../utils/validation.js';
import type { Blockchain } from '../types/index.js';
import { handleControllerError } from '../utils/errors.js';

export async function getTokenBalances(req: Request, res: Response) {
  try {
    const { blockchain, walletAddress } = req.query;

    if (!blockchain || !walletAddress) {
      return res.status(400).json({
        error: 'Missing required parameters: blockchain and walletAddress',
      });
    }

    validateRequest(blockchain as string, walletAddress as string);

    const balances = await tokenService.getTokenBalances(
      blockchain as Blockchain,
      walletAddress as string
    );

    res.json({
      blockchain,
      walletAddress,
      tokens: balances,
    });
  } catch (error) {
    handleControllerError(error, res);
  }
}
