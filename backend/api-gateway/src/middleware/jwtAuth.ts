import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config';

const PUBLIC_PREFIXES = ['/health', '/api/auth', '/api/storage/public', '/api/admin/photos'];

export function jwtAuth(req: Request, res: Response, next: NextFunction): void {
  const isPublic = PUBLIC_PREFIXES.some((prefix) => req.path.startsWith(prefix));
  if (isPublic) {
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  const tokenFromQuery = req.query.token as string | undefined;

  if (!authHeader?.startsWith('Bearer ') && !tokenFromQuery) {
    res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Missing bearer token'
      }
    });
    return;
  }

  const token = authHeader ? authHeader.replace('Bearer ', '') : tokenFromQuery!;

  try {
    const claims = jwt.verify(token, config.jwtSecret) as Record<string, unknown>;
    req.headers['x-user-id'] = String(claims.sub ?? '');
    req.headers['x-user-role'] = String(claims.role ?? '');
    req.headers['x-company-id'] = claims.companyId ? String(claims.companyId) : '';
    req.headers['x-user-alias'] = claims.alias ? String(claims.alias) : '';
    next();
  } catch (_error) {
    res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Invalid or expired token'
      }
    });
  }
}
