import type { Response } from 'express';

const MAX_PG_INT4 = 2147483647;
const MAX_MONEY_AMOUNT = 99999999.99;

export class AppError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

function parseStrictNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function parsePositiveInt(value: unknown, fieldName: string): number {
  const parsed = parseStrictNumber(value);
  if (
    parsed === null ||
    !Number.isInteger(parsed) ||
    parsed <= 0 ||
    parsed > MAX_PG_INT4
  ) {
    throw new AppError(400, `Invalid ${fieldName}`);
  }
  return parsed;
}

export function parseNonNegativeInt(value: unknown, fieldName: string): number {
  const parsed = parseStrictNumber(value);
  if (
    parsed === null ||
    !Number.isInteger(parsed) ||
    parsed < 0 ||
    parsed > MAX_PG_INT4
  ) {
    throw new AppError(400, `${fieldName} must be a valid non-negative integer`);
  }
  return parsed;
}

export function parseMoneyInput(value: unknown, fieldName: string): string {
  const parsed = parseStrictNumber(value);
  if (parsed === null || parsed < 0 || parsed > MAX_MONEY_AMOUNT) {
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
