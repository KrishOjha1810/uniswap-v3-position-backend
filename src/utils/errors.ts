import type { Response } from 'express';


// Base custom error
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public isOperational: boolean = true,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Blockchain/RPC errors → 503
export class BlockchainError extends AppError {
  constructor(message: string, public originalError?: unknown) {
    super(`Blockchain service error: ${message}`, 503);
  }
}

// Input validation errors → 400
export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

// Resource not found → 404
export class NotFoundError extends AppError {
  constructor(resource: string, identifier: string) {
    super(`${resource} not found: ${identifier}`, 404);
  }
}

// Transaction failures → 400 (user-fixable) or 503 (node issue)
export class InsufficientFundsError extends AppError {
  constructor(message: string = 'Insufficient funds to complete transaction') {
    super(message, 400);
  }
}

export class TransactionRevertedError extends AppError {
  constructor(message: string, public revertReason?: string) {
    super(`Transaction reverted: ${message}`, 400);
  }
}

export class NonceError extends AppError {
  constructor(message: string = 'Nonce too low or already used') {
    super(message, 400);
  }
}

export class GasEstimationError extends AppError {
  constructor(message: string = 'Gas estimation failed') {
    super(message, 400);
  }
}

/**
 * Wraps an ethers/web3 error into a typed AppError
 */
export function parseBlockchainError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error; // already typed
  }

  if (!(error instanceof Error)) {
    return new BlockchainError('Unknown blockchain error');
  }

  const msg = error.message.toLowerCase();

  // RPC/network failures
  if (
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('could not detect') ||
    msg.includes('missing revert data') ||
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('econnrefused')
  ) {
    return new BlockchainError(error.message, error);
  }

  // Insufficient funds / STF (Solidity transfer failed)
  if (msg.includes('insufficient') || msg.includes('stf')) {
    return new InsufficientFundsError(error.message);
  }

  // Nonce issues
  if (msg.includes('nonce') && (msg.includes('too low') || msg.includes('already known'))) {
    return new NonceError(error.message);
  }

  // Gas estimation failures
  if (msg.includes('cannot estimate gas') || msg.includes('gas required exceeds')) {
    return new GasEstimationError(error.message);
  }

  // Generic revert (execution reverted)
  if (msg.includes('execution reverted') || msg.includes('revert')) {
    // Try to extract revert reason if available
    const revertMatch = msg.match(/execution reverted: (.+)/);
    const reason = revertMatch ? revertMatch[1] : undefined;
    return new TransactionRevertedError(error.message, reason);
  }

  // Default: treat as blockchain error
  return new BlockchainError(error.message, error);
}

export function handleControllerError(error: unknown, res: Response): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
  } else {
    console.error('Unexpected error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}