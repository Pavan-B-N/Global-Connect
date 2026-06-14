import { Router } from 'express';
import jobHandler from '../utils/handler/JobHandler';

const router = Router();

router.get('/healthz', (_req, res) => {
  res.status(200).json({ success: true, service: 'job-service' });
});

router.post('/', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const userId = String(req.headers['x-user-id'] ?? '');
  const companyId = String(req.headers['x-company-id'] ?? '');
  const data = await jobHandler.createJob(role, userId, companyId, req.body);
  res.status(201).json({ success: true, data });
});

router.get('/', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const userId = String(req.headers['x-user-id'] ?? '');
  const data = await jobHandler.listJobs(role, userId);
  res.status(200).json({ success: true, data });
});

router.put('/:jobId', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const data = await jobHandler.updateJob(role, req.params.jobId, req.body);
  res.status(200).json({ success: true, data });
});

router.patch('/:jobId/status', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const data = await jobHandler.updateJobStatus(role, req.params.jobId, req.body.status);
  res.status(200).json({ success: true, data });
});

router.post('/:jobId/apply', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const candidateId = String(req.headers['x-user-id'] ?? '');
  const data = await jobHandler.applyToJob(role, candidateId, req.params.jobId);
  res.status(201).json({ success: true, data });
});

router.get('/my-applications/stats', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const candidateId = String(req.headers['x-user-id'] ?? '');
  const data = await jobHandler.getMyApplicationStats(role, candidateId);
  res.status(200).json({ success: true, data });
});

router.get('/my-applications', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const candidateId = String(req.headers['x-user-id'] ?? '');
  const result = await jobHandler.getMyApplications(role, candidateId, req.query);
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

router.get('/my-applications/:appId', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const candidateId = String(req.headers['x-user-id'] ?? '');
  const data = await jobHandler.getMyApplication(role, candidateId, req.params.appId);
  res.status(200).json({ success: true, data });
});

router.get('/:jobId', async (req, res) => {
  const data = await jobHandler.getJobById(req.params.jobId);
  res.status(200).json({ success: true, data });
});

router.get('/:jobId/applications/stats', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const data = await jobHandler.getJobApplicationStats(role, req.params.jobId);
  res.status(200).json({ success: true, data });
});

router.get('/:jobId/applications', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const result = await jobHandler.getJobApplications(role, req.params.jobId, req.query);
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

router.patch('/:jobId/applications/:applicationId/status', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const data = await jobHandler.updateApplicationStatus(role, req.params.jobId, req.params.applicationId, req.body.status);
  res.status(200).json({ success: true, data });
});

export default router;
