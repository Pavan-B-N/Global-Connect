import { Router, Request, Response } from 'express';
import atsHandler from '../utils/handler/ATSHandler';
import { subscribe } from '../utils/sse';

const router = Router();

/* POST /api/ats/run/:jobId — Trigger an ATS run */
router.post('/run/:jobId', async (req: Request, res: Response) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const userId = String(req.headers['x-user-id'] ?? '');
  const data = await atsHandler.startRun(role, userId, req.params.jobId);
  res.status(202).json({ success: true, data });
});

/* GET /api/ats/runs/:runId/stream — SSE stream for real-time updates */
router.get('/runs/:runId/stream', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(`event: connected\ndata: {"runId":"${req.params.runId}"}\n\n`);
  subscribe(req.params.runId, res);
});

/* GET /api/ats/runs/:runId — Get run status / results */
router.get('/runs/:runId', async (req: Request, res: Response) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const data = await atsHandler.getRunStatus(role, req.params.runId);
  res.status(200).json({ success: true, data });
});

/* GET /api/ats/job/:jobId/runs — Get all runs for a job */
router.get('/job/:jobId/runs', async (req: Request, res: Response) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const data = await atsHandler.getRunsForJob(role, req.params.jobId);
  res.status(200).json({ success: true, data });
});

export default router;
