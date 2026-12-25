import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../../prisma/db.js';

export interface AuthRequest extends Request {
  user?: {
    userId: number;
    role: string;
  };
}

export async function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.split(' ')[1]
    : undefined;

  if (!token) {
    return res.status(401).json({
      message: 'Access denied. Token required.',
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      message: 'JWT_SECRET is not configured',
    });
  }

  let decoded: { userId: number; role: string };
  try {
    decoded = jwt.verify(token, secret) as {
      userId: number;
      role: string;
    };
  } catch {
    return res.status(403).json({
      message: 'Invalid or expired token',
    });
  }

  try {
    const dbUser = await db.orm.public.User
      .where((u) => u.id.eq(decoded.userId))
      .select('id', 'role', 'status')
      .first();

    if (!dbUser) {
      return res.status(401).json({
        message: 'Account no longer exists',
      });
    }

    if (dbUser.status !== 'ACTIVE') {
      return res.status(403).json({
        message: 'Account is suspended',
      });
    }

    req.user = { userId: dbUser.id, role: dbUser.role };
    next();
  } catch (error) {
    console.error('Auth verification DB lookup error:', error);
    return res.status(500).json({
      message: 'Authentication check failed',
    });
  }
}

export function authorizeRoles(...allowedRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. Insufficient permissions.',
      });
    }

    next();
  };
}
