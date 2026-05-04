import type { Request, Response, NextFunction } from 'express';

// TODO: verify JWT from Authorization header and attach req.user
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  next();
}
