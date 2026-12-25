import type { Response } from 'express';

export class AppError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

export function parsePositiveInt(value: unknown, fieldName: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(400, `Invalid ${fieldName}`);
  }
  return parsed;
}

export function parseNonNegativeInt(value: unknown, fieldName: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new AppError(400, `${fieldName} must be a non-negative integer`);
  }
  return parsed;
}

export function parseMoneyInput(value: unknown, fieldName: string): string {
  const parsed = typeof value === 'string' ? Number(value.trim()) : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new AppError(400, `${fieldName} must be a valid non-negative amount`);
  }
  return (Math.round(parsed * 100) / 100).toFixed(2);
}

export function toMoneyNumber(value: string | number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Math.round(parsed * 100) / 100;
}

export function toMoneyString(value: number): string {
  return (Math.round(value * 100) / 100).toFixed(2);
}

export function handleRouteError(
  res: Response,
  error: unknown,
  fallbackMessage: string,
  logContext?: string
) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ message: error.message });
  }

  console.error(logContext ?? fallbackMessage, error);
  return res.status(500).json({ message: fallbackMessage });
}
