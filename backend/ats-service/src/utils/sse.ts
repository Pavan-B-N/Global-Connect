import { Response } from 'express';

/** Simple in-memory SSE pub-sub keyed by runId */
const listeners = new Map<string, Set<Response>>();

export function subscribe(runId: string, res: Response): void {
  if (!listeners.has(runId)) listeners.set(runId, new Set());
  listeners.get(runId)!.add(res);
  res.on('close', () => {
    listeners.get(runId)?.delete(res);
    if (listeners.get(runId)?.size === 0) listeners.delete(runId);
  });
}

export function publish(runId: string, event: string, data: unknown): void {
  const clients = listeners.get(runId);
  if (!clients) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    res.write(payload);
  }
}

export function closeAll(runId: string): void {
  const clients = listeners.get(runId);
  if (!clients) return;
  for (const res of clients) {
    res.write(`event: done\ndata: {}\n\n`);
    res.end();
  }
  listeners.delete(runId);
}
