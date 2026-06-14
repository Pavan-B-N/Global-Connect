import { Request, Response, NextFunction } from 'express';
import { AppError } from './errors';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  console.error('[auth-service] Error:', err.constructor?.name, err.message);
  if (err.statusCode && err.code) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message },
    });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message },
    });
    return;
  }
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.path}` },
  });
}
