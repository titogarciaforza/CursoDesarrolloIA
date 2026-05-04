import type { Request, Response, NextFunction } from 'express';

// TODO: check req.user.role === 'admin', otherwise respond 403
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  next();
}
