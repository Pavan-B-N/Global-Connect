import axios from 'axios';

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const STORAGE_KEY = 'gc_admin_token';

const api = axios.create({ baseURL: BASE });

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem(STORAGE_KEY);
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) { localStorage.removeItem(STORAGE_KEY); window.location.href = '/login'; }
  return Promise.reject(err);
});

const unwrap = (r: any) => r.data?.data ?? r.data;

export const authAPI = {
  login: (email: string, password: string) => api.post('/auth/admin/login', { email, password }).then(unwrap),
  me: () => api.get('/auth/me').then(unwrap),
};

export const adminAPI = {
  stats: () => api.get('/admin/stats').then(unwrap),

  // Companies
  companies: () => api.get('/admin/companies').then(unwrap),
  companyDetail: (id: string) => api.get(`/admin/companies/${id}`).then(unwrap),
  companyBranches: (id: string) => api.get(`/admin/companies/${id}/branches`).then(unwrap),
  companyDocuments: (id: string) => api.get(`/admin/companies/${id}/documents`).then(unwrap),
  companyVerification: (id: string) => api.get(`/admin/companies/${id}/verification`).then(unwrap),
  createCompany: (formData: FormData) => api.post('/admin/companies', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  updateCompany: (id: string, data: any) => api.patch(`/admin/companies/${id}`, data).then(unwrap),
  toggleBlockCompany: (id: string) => api.patch(`/admin/companies/${id}/toggle-block`).then(unwrap),
  setPrimaryBranch: (companyId: string, branchId: string) => api.patch(`/admin/companies/${companyId}/branches/${branchId}/set-primary`).then(unwrap),

  // Alias check
  checkAlias: (alias: string) => api.get(`/admin/check-alias/${encodeURIComponent(alias)}`).then(unwrap),

  // Company verification workflow
  updateVerification: (id: string, data: { status: string; notes?: string }) => api.patch(`/admin/companies/${id}/verification`, data).then(unwrap),

  // Company documents
  uploadCompanyDocs: (id: string, formData: FormData) => api.post(`/admin/companies/${id}/documents`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  downloadCompanyDoc: (companyId: string, docId: string) => {
    return api.get(`/admin/companies/${companyId}/documents/${docId}/download`, { responseType: 'blob' })
      .then(r => {
        const disposition = r.headers['content-disposition'] || '';
        const match = disposition.match(/filename="?([^"]+)"?/);
        const filename = match?.[1] || 'document';
        const url = URL.createObjectURL(r.data);
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.target = '_blank'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      });
  },
  viewCompanyDoc: (companyId: string, docId: string) => {
    return api.get(`/admin/companies/${companyId}/documents/${docId}/download`, { responseType: 'blob' })
      .then(r => {
        const url = URL.createObjectURL(r.data);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      });
  },
  deleteCompanyDoc: (companyId: string, docId: string) => api.delete(`/admin/companies/${companyId}/documents/${docId}`).then(unwrap),
};

export const photoUrl = (folder: string, companyId: string, filename: string) =>
  `${BASE}/storage/public/${folder}/${companyId}/${filename}`;

// Resolve a storage public URL (returned by API) to a full browser-loadable URL
const ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/api$/, '');
export const assetUrl = (relativePath: string) => relativePath.startsWith('http') ? relativePath : `${ORIGIN}${relativePath}`;

export { STORAGE_KEY };
export default api;
