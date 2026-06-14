const GATEWAY = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export interface ServiceHealth {
  name: string;
  url: string;
  port: number;
  status: 'healthy' | 'unhealthy';
  latency: number;
  uptime?: number;
  error?: string;
}

export interface PlatformStats {
  companies: number;
  candidates: number;
  recruiters: number;
  pendingRequests: number;
}

const SERVICES = [
  { name: 'API Gateway',       url: GATEWAY,                        port: 5000 },
  { name: 'Auth Service',      url: 'http://localhost:3001',        port: 3001 },
  { name: 'Profile Service',   url: 'http://localhost:3002',        port: 3002 },
  { name: 'Job Service',       url: 'http://localhost:3003',        port: 3003 },
  { name: 'Connect Service',   url: 'http://localhost:3004',        port: 3004 },
  { name: 'Admin Service',     url: 'http://localhost:3008',        port: 3008 },
];

async function checkService(svc: typeof SERVICES[number]): Promise<ServiceHealth> {
  const start = performance.now();
  try {
    const res = await fetch(`${svc.url}/health`, { signal: AbortSignal.timeout(5000) });
    const latency = Math.round(performance.now() - start);
    if (!res.ok) return { ...svc, status: 'unhealthy', latency, error: `HTTP ${res.status}` };
    const body = await res.json().catch(() => ({}));
    return { ...svc, status: 'healthy', latency, uptime: body.uptime ?? body.data?.uptime };
  } catch (err) {
    return { ...svc, status: 'unhealthy', latency: Math.round(performance.now() - start), error: err instanceof Error ? err.message : 'Connection failed' };
  }
}

async function authRequest<T>(path: string): Promise<T> {
  const token = localStorage.getItem('gc_monitor_token');
  const res = await fetch(`${GATEWAY}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const body = await res.json();
  return body.data ?? body;
}

export const monitor = {
  checkAllServices: () => Promise.all(SERVICES.map(checkService)),

  getStats: () => authRequest<PlatformStats>('/api/admin/stats'),

  login: async (email: string, password: string) => {
    const res = await fetch(`${GATEWAY}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role: 'admin' }),
    });
    if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.error?.message || 'Login failed'); }
    const body = await res.json();
    const token = body.data?.token || body.token;
    if (token) localStorage.setItem('gc_monitor_token', token);
    return token;
  },

  logout: () => localStorage.removeItem('gc_monitor_token'),
  isAuthenticated: () => !!localStorage.getItem('gc_monitor_token'),

  services: SERVICES,
};
