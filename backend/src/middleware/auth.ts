import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { sendError } from '../lib/errors';
import type { JwtPayload } from '../types';

/** Parses the Bearer token and attaches req.user. Always calls next(). */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      const secret = process.env.JWT_SECRET ?? 'minijira_dev_secret_2026';
      req.user = jwt.verify(token, secret) as JwtPayload;
    } catch {
      // Token inválido o expirado — req.user queda undefined.
    }
  }
  next();
}

/** Rejects with 401 if no valid token is present. Use after authenticate. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    sendError(res, 401, 'UNAUTHORIZED', 'Authentication required');
    return;
  }
  next();
}
