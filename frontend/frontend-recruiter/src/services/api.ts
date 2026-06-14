import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_BASE, timeout: 30000, headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gc_recruiter_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    if ((status === 401 || status === 403) && !window.location.pathname.includes('/login')) { localStorage.removeItem('gc_recruiter_token'); window.location.href = '/login'; }
    return Promise.reject(new Error(error.response?.data?.error?.message || error.message || 'Something went wrong'));
  }
);

export const authAPI = {
  verifyCompany: (alias: string) => api.get(`/auth/company/verify/${alias}`),
  login: (data: { companyAlias: string; companyEmail: string; password: string }) => api.post('/auth/recruiter/login', data),
  me: () => api.get('/auth/me'),
};

export const jobAPI = {
  list: () => api.get('/jobs'),
  create: (data: Record<string, unknown>) => api.post('/jobs', data),
  getById: (id: string) => api.get(`/jobs/${id}`),
  update: (id: string, data: Record<string, unknown>) => api.put(`/jobs/${id}`, data),
  toggleStatus: (id: string, status: string) => api.patch(`/jobs/${id}/status`, { status }),
  applications: (jobId: string, params?: { status?: string; page?: number; limit?: number }) =>
    api.get(`/jobs/${jobId}/applications`, { params }),
  applicationsStats: (jobId: string) => api.get(`/jobs/${jobId}/applications/stats`),
  updateAppStatus: (jobId: string, appId: string, status: string) => api.patch(`/jobs/${jobId}/applications/${appId}/status`, { status }),
};

export const profileAPI = {
  search: (params?: Record<string, string>) => api.get('/profiles/search', { params }),
  getByAlias: (alias: string) => api.get(`/profiles/${alias}`),
  getComments: (alias: string) => api.get(`/profiles/${alias}/comments`),
  addComment: (alias: string, data: Record<string, unknown>) => api.post(`/profiles/${alias}/comments`, data),
};

export const connectsAPI = {
  reportees: () => api.get('/connects/reportees'),
  submit: (data: Record<string, unknown>) => api.post('/connects', data),
  forEmployee: (employeeId: string) => api.get(`/connects/for/${employeeId}`),
  byMe: () => api.get('/connects/by-me'),
  pending: () => api.get('/connects/pending'),
  review: (id: string, data: Record<string, unknown>) => api.post(`/connects/review/${id}`, data),
  getById: (id: string) => api.get(`/connects/${id}`),
  connectsByAlias: (alias: string) => api.get(`/connects/candidate/connects/${alias}`),
};

export const atsAPI = {
  runATS: (jobId: string) => api.post(`/ats/run/${jobId}`, {}),
  getRunStatus: (runId: string) => api.get(`/ats/runs/${runId}`),
  getRunsForJob: (jobId: string) => api.get(`/ats/job/${jobId}/runs`),
  streamUrl: (runId: string) => `${API_BASE}/ats/runs/${runId}/stream`,
};

export default api;
