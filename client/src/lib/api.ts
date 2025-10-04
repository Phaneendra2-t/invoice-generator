import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// API functions
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: any) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
};

export const invoiceAPI = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/invoices/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  list: (params?: any) => api.get('/invoices', { params }),
  get: (id: string) => api.get(`/invoices/${id}`),
  update: (id: string, data: any) => api.put(`/invoices/${id}`, data),
  approve: (id: string, notes?: string) =>
    api.post(`/invoices/${id}/approve`, { notes }),
  reject: (id: string, reason: string) =>
    api.post(`/invoices/${id}/reject`, { reason }),
  delete: (id: string) => api.delete(`/invoices/${id}`),
  stats: () => api.get('/invoices/stats'),
};

export const paymentAPI = {
  create: (data: any) =>
    api.post('/payments', data, {
      headers: { 'X-Idempotency-Key': `${Date.now()}-${Math.random()}` },
    }),
  process: (id: string) =>
    api.post(`/payments/${id}/process`, null, {
      headers: { 'X-Idempotency-Key': `${Date.now()}-${Math.random()}` },
    }),
  list: (params?: any) => api.get('/payments', { params }),
  get: (id: string) => api.get(`/payments/${id}`),
  refund: (id: string, reason: string) =>
    api.post(`/payments/${id}/refund`, { reason }),
  stats: () => api.get('/payments/stats'),
};

export const reconciliationAPI = {
  generateReport: (startDate: string, endDate: string) =>
    api.get('/reconciliation/report', { params: { startDate, endDate } }),
  exportPDF: (startDate: string, endDate: string) =>
    api.get('/reconciliation/report/pdf', {
      params: { startDate, endDate },
      responseType: 'blob',
    }),
  reconcileAll: () => api.post('/reconciliation/reconcile-all'),
};
