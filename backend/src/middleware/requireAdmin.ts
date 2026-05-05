import type { Request, Response, NextFunction } from 'express';
import { sendError } from '../lib/errors';

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    sendError(res, 403, 'FORBIDDEN', 'Admin access required');
    return;
  }
  next();
}
