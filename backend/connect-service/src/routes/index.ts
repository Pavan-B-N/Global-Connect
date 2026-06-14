import { Router } from 'express';
import connectHandler from '../utils/handler/ConnectHandler';

const router = Router();

router.get('/healthz', (_req, res) => {
  res.status(200).json({ success: true, service: 'connect-service' });
});

// ── Manager / Recruiter endpoints ──

router.get('/reportees', async (req, res) => {
  const data = await connectHandler.getReportees(req.headers.authorization);
  res.json({ success: true, data });
});

router.get('/pending', async (req, res) => {
  const data = await connectHandler.getPending(req.headers.authorization);
  res.json({ success: true, data });
});

router.post('/review/:id', async (req, res) => {
  const data = await connectHandler.reviewConnect(req.headers.authorization, req.params.id, req.body);
  res.json({ success: true, data });
});

router.post('/', async (req, res) => {
  const data = await connectHandler.createDirectFeedback(req.headers.authorization, req.body);
  res.status(201).json({ success: true, data });
});

router.get('/by-me', async (req, res) => {
  const data = await connectHandler.getByMe(req.headers.authorization);
  res.json({ success: true, data });
});

router.get('/for/:employeeId', async (req, res) => {
  const data = await connectHandler.getForEmployee(req.headers.authorization, req.params.employeeId);
  res.json({ success: true, data });
});

// ── Candidate endpoints ──

router.post('/candidate/submit', async (req, res) => {
  const data = await connectHandler.candidateSubmit(req.headers.authorization, req.body);
  res.status(201).json({ success: true, data });
});

router.get('/candidate/my-connects', async (req, res) => {
  const data = await connectHandler.getMyConnects(req.headers.authorization);
  res.json({ success: true, data });
});

router.get('/candidate/manager-info', async (req, res) => {
  const data = await connectHandler.getManagerInfo(req.headers.authorization);
  res.json({ success: true, data });
});

router.get('/candidate/connects/:alias', async (req, res) => {
  const data = await connectHandler.getCandidateConnects(req.headers.authorization, req.params.alias);
  res.json({ success: true, data });
});

router.get('/:id', async (req, res) => {
  const data = await connectHandler.getById(req.headers.authorization, req.params.id);
  res.json({ success: true, data });
});

export default router;
