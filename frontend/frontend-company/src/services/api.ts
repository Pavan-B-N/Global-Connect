import axios from 'axios';
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const api = axios.create({ baseURL: API_BASE, timeout: 30000, headers: { 'Content-Type': 'application/json' } });
api.interceptors.request.use((c) => { const t = localStorage.getItem('gc_company_token'); if (t) c.headers.Authorization = `Bearer ${t}`; return c; });
api.interceptors.response.use((r) => r.data, (e) => {
  const status = e.response?.status;
  if ((status === 401 || status === 403) && !window.location.pathname.includes('/login')) {
    localStorage.removeItem('gc_company_token'); window.location.href = '/login';
  }
  return Promise.reject(new Error(e.response?.data?.error?.message || e.message || 'Something went wrong'));
});

export const photoUrl = (folder: string, companyId: string, filename: string) =>
  `${API_BASE}/storage/public/${folder}/${companyId}/${filename}`;

export const authAPI = {
  login: (d: { companyAlias: string; password: string }) => api.post('/auth/company/login', d),
  resetPassword: (d: { currentPassword: string; newPassword: string }) => api.post('/auth/company/reset-password', d),
  me: () => api.get('/auth/me'),
};
export const jobAPI = { list: () => api.get('/jobs'), applications: (id: string) => api.get(`/jobs/${id}/applications`), updateAppStatus: (jid: string, aid: string, status: string) => api.patch(`/jobs/${jid}/applications/${aid}/status`, { status }), create: (d: Record<string, unknown>) => api.post('/jobs', d) };
export const companyAPI = {
  profile: () => api.get('/admin/company/profile'),
  uploadPhotos: (fd: FormData) => api.post('/admin/company/photos', fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  teams: () => api.get('/admin/company/teams'),
  createTeam: (d: Record<string, unknown>) => api.post('/admin/company/teams', d),
  updateTeam: (id: string, d: Record<string, unknown>) => api.patch(`/admin/company/teams/${id}`, d),
  deleteTeam: (id: string) => api.delete(`/admin/company/teams/${id}`),
  recruiters: () => api.get('/admin/company/recruiters'),
  createRecruiter: (d: Record<string, unknown>) => api.post('/admin/company/recruiters', d),
  addBranch: (d: Record<string, unknown>) => api.post('/admin/company/branches', d),
  updateBranch: (branchId: string, d: Record<string, unknown>) => api.patch(`/admin/company/branches/${branchId}`, d),
  uploadBranchPhotos: (branchId: string, fd: FormData) => api.post(`/admin/company/branches/${branchId}/photos`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteBranchPhoto: (branchId: string, photoId: string) => api.delete(`/admin/company/branches/${branchId}/photos/${photoId}`),
  employees: () => api.get('/admin/company/employees'),
  createEmployee: (d: Record<string, unknown>) => api.post('/admin/company/employees', d),
  updateEmployee: (id: string, d: Record<string, unknown>) => api.patch(`/admin/company/employees/${id}`, d),
  deleteEmployee: (id: string) => api.delete(`/admin/company/employees/${id}`),
  searchEmployees: (q: string) => api.get('/admin/company/employees/search', { params: { q } }),
  searchCandidates: (q: string) => api.get('/admin/company/candidates/search', { params: { q } }),
};
export default api;
