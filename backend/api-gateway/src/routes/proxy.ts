import { Router } from 'express';
import config from '../config';
import { buildProxy } from '../utils/proxyHelper/buildProxy';
import { buildStreamProxy } from '../utils/proxyHelper/buildStreamProxy';

const router = Router();

/**
 * ALL /auth/* — Proxy to auth-service for authentication endpoints
 */
router.use('/auth', buildProxy(config.services.auth, '/api/auth'));

/**
 * ALL /profiles/* — Proxy to profile-service for candidate profile management
 */
router.use('/profiles', buildProxy(config.services.profile, '/api/profiles'));

/**
 * ALL /jobs/* — Proxy to job-service for job posting and applications
 */
router.use('/jobs', buildProxy(config.services.job, '/api/jobs'));

/**
 * ALL /connects/* — Proxy to connect-service for connects and reviews
 */
router.use('/connects', buildProxy(config.services.connect, '/api/connects'));

/**
 * ALL /admin/* — Proxy to admin-service for company/recruiter/employee management
 */
router.use('/admin', buildProxy(config.services.admin, '/api/admin'));

/**
 * ALL /storage/public/* — Proxy to storage-service public file serving
 */
router.use('/storage/public', buildProxy(config.services.storage, '/public'));

/**
 * ALL /storage/* — Proxy to storage-service internal API (stream mode for file uploads)
 */
router.use('/storage', buildStreamProxy(config.services.storage, '/api/storage'));

/**
 * ALL /ats/runs/* — Proxy to ats-service (stream mode for SSE real-time updates)
 */
router.use('/ats/runs', buildStreamProxy(config.services.ats, '/api/ats/runs'));

/**
 * ALL /ats/* — Proxy to ats-service for ATS operations
 */
router.use('/ats', buildProxy(config.services.ats, '/api/ats'));

export default router;
