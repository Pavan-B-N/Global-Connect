import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import authHandler from '../utils/handler/AuthHandler';
import config from '../config';
import { AuthenticationError, ForbiddenError } from '../middleware/errors';

const router = Router();

const wrap = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);

/**
 * GET /company/verify/:alias — Verify company exists by alias (recruiter login step 1)
 *
 * @param alias Company alias to verify
 * @response 200 { success, data: { name, companyAlias } }
 * @response 404 Company not found, unverified, or blocked
 */
router.get('/company/verify/:alias', wrap(async (req, res) => {
  const result = await authHandler.verifyCompany(req.params.alias);
  res.json({ success: true, data: result });
}));

/**
 * POST /candidate/signup — Register a new candidate account
 *
 * @body { name, email, password }
 * @response 201 { success, data: { token, user } }
 */
router.post('/candidate/signup', wrap(async (req, res) => {
  const result = await authHandler.signupCandidate(req.body);
  res.status(201).json({ success: true, data: result });
}));

/**
 * POST /candidate/login — Authenticate a candidate
 *
 * @body { email, password }
 * @response 200 { success, data: { token, user } }
 */
router.post('/candidate/login', wrap(async (req, res) => {
  const result = await authHandler.loginCandidate(req.body);
  res.status(200).json({ success: true, data: result });
}));

/**
 * POST /company/login — Authenticate a company admin
 *
 * @body { email, password }
 * @response 200 { success, data: { token, user } }
 */
router.post('/company/login', wrap(async (req, res) => {
  const result = await authHandler.loginCompany(req.body);
  res.status(200).json({ success: true, data: result });
}));

/**
 * POST /company/reset-password — Reset company password (first login)
 *
 * @header Authorization Bearer <token>
 * @body { currentPassword, newPassword }
 * @response 200 { success, data: { success: true } }
 */
router.post('/company/reset-password', wrap(async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) throw new AuthenticationError('Token required');
  const claims = jwt.verify(auth.slice(7), config.jwt.secret) as any;
  if (claims.role !== 'company') throw new ForbiddenError('Not a company token');
  const result = await authHandler.resetCompanyPassword(claims.sub, req.body.currentPassword, req.body.newPassword);
  res.status(200).json({ success: true, data: result });
}));

/**
 * POST /recruiter/login — Authenticate a recruiter
 *
 * @body { email, password, companyAlias }
 * @response 200 { success, data: { token, user } }
 */
router.post('/recruiter/login', wrap(async (req, res) => {
  const result = await authHandler.loginRecruiter(req.body);
  res.status(200).json({ success: true, data: result });
}));

/**
 * POST /admin/login — Authenticate a platform admin
 *
 * @body { email, password }
 * @response 200 { success, data: { token, user } }
 */
router.post('/admin/login', wrap(async (req, res) => {
  const result = await authHandler.loginAdmin(req.body);
  res.status(200).json({ success: true, data: result });
}));

/**
 * GET /me — Get current user claims from JWT, with block checks
 *
 * @header Authorization Bearer <token>
 * @response 200 { success, data: JwtClaims }
 * @response 403 Account or company is blocked
 */
router.get('/me', wrap(async (req, res) => {
  const claims = await authHandler.getMe(req.headers.authorization);
  res.status(200).json({ success: true, data: claims });
}));

/**
 * POST /logout — Acknowledge logout (stateless, token invalidation is client-side)
 *
 * @response 200 { success, message }
 */
router.post('/logout', async (_req, res) => {
  res.status(200).json({ success: true, message: 'logout acknowledged' });
});

export default router;
