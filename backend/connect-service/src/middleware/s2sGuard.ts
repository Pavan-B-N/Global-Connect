import { NextFunction, Request, Response } from 'express';
import config from '../config';

export function s2sGuard(req: Request, res: Response, next: NextFunction): void {
  const key = req.headers['x-internal-key'];
  if (!key || key !== config.s2sToken.secret) {
    res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Invalid service-to-service key' } });
    return;
  }
  next();
}
