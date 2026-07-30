import { ValidationError } from './errors.js';
import type { Blockchain } from '../types/index.js';

export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export function isValidBlockchain(blockchain: string): blockchain is Blockchain {
  return blockchain === 'mainnet' || blockchain === 'sepolia';
}

export function validateRequest(blockchain: string, walletAddress: string): void {
  if (!isValidBlockchain(blockchain)) {
    throw new ValidationError(`Invalid blockchain: ${blockchain}. Must be 'mainnet' or 'sepolia'`);
  }
  if (!isValidAddress(walletAddress)) {
    throw new ValidationError(`Invalid Ethereum address: ${walletAddress}`);
  }
}

export function isBlockchainError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('rpc') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('503') ||
    msg.includes('could not detect network') ||
    msg.includes('missing revert data')
  );
}

export function isInsufficientFundsError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return msg.includes('insufficient') || msg.includes('stf');
}

export function validatePositiveAmount(amount: string, fieldName: string): void {
  const num = parseFloat(amount);
  if (isNaN(num) || num <= 0) {
    throw new ValidationError(`${fieldName} must be a positive number`);
  }
}

/**
 * Wraps a promise with a timeout.
 * Rejects with a timeout error if the promise doesn't resolve within timeoutMs.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operationName: string = 'Operation',
): Promise<T> {
  let timeoutId: NodeJS.Timeout;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${operationName} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([promise, timeoutPromise]);
    clearTimeout(timeoutId!);
    return result;
  } catch (error) {
    clearTimeout(timeoutId!);
    throw error;
  }
}

