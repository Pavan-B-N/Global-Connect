import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gc_candidate_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if ((status === 401 || status === 403) && !url.includes('/auth/candidate/login') && !url.includes('/auth/candidate/signup')) {
      localStorage.removeItem('gc_candidate_token');
      window.location.href = '/login';
      return Promise.reject(new Error('Session expired. Please log in again.'));
    }
    const message = error.response?.data?.error?.message || error.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

export const authAPI = {
  login: (data: { email: string; password: string }) => api.post('/auth/candidate/login', data),
  signup: (data: { name: string; email: string; phone: string; password: string }) => api.post('/auth/candidate/signup', data),
  me: () => api.get('/auth/me'),
};

export const profileAPI = {
  get: (alias: string) => api.get(`/profiles/${alias}`),
  search: (params?: Record<string, string>) => api.get('/profiles/search', { params }),
  update: (data: Record<string, unknown>) => api.put('/profiles/me', data),
  updateName: (name: string) => api.patch('/profiles/me/name', { name }),
  toggleOpenToWork: (isOpenToWork: boolean) => api.patch('/profiles/me/open-to-work', { isOpenToWork }),
  // Experience
  addExperience: (data: any) => api.post('/profiles/me/experience', data),
  updateExperience: (expId: string, data: any) => api.patch(`/profiles/me/experience/${expId}`, data),
  deleteExperience: (expId: string) => api.delete(`/profiles/me/experience/${expId}`),
  // Education
  addEducation: (data: any) => api.post('/profiles/me/education', data),
  updateEducation: (eduId: string, data: any) => api.patch(`/profiles/me/education/${eduId}`, data),
  deleteEducation: (eduId: string) => api.delete(`/profiles/me/education/${eduId}`),
  // Projects
  addProject: (data: any) => api.post('/profiles/me/projects', data),
  updateProject: (projId: string, data: any) => api.patch(`/profiles/me/projects/${projId}`, data),
  deleteProject: (projId: string) => api.delete(`/profiles/me/projects/${projId}`),
  // Manager comments
  getComments: (alias: string) => api.get(`/profiles/${alias}/comments`),
  // Photo uploads
  uploadPhoto: (file: File) => {
    const fd = new FormData();
    fd.append('photo', file);
    return api.post('/profiles/me/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  deletePhoto: () => api.delete('/profiles/me/photo'),
  uploadCover: (file: File) => {
    const fd = new FormData();
    fd.append('cover', file);
    return api.post('/profiles/me/cover', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  deleteCover: () => api.delete('/profiles/me/cover'),
};

export const jobAPI = {
  list: () => api.get('/jobs'),
  getById: (id: string) => api.get(`/jobs/${id}`),
  apply: (jobId: string) => api.post(`/jobs/${jobId}/apply`, {}),
  myApplications: (params?: { status?: string; page?: number; limit?: number }) =>
    api.get('/jobs/my-applications', { params }),
  myApplicationsStats: () => api.get('/jobs/my-applications/stats'),
  getApplication: (appId: string) => api.get(`/jobs/my-applications/${appId}`),
};

export const companyAPI = {
  getPublic: (companyId: string) => api.get(`/admin/info/company/${companyId}`),
};

export const recruiterAPI = {
  getPublic: (recruiterId: string) => api.get(`/admin/info/recruiter/${recruiterId}`),
};

export const connectsAPI = {
  managerInfo: () => api.get('/connects/candidate/manager-info'),
  submit: (data: Record<string, unknown>) => api.post('/connects/candidate/submit', data),
  myConnects: () => api.get('/connects/candidate/my-connects'),
  getById: (id: string) => api.get(`/connects/${id}`),
};

export default api;
