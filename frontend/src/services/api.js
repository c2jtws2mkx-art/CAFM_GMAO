// src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle token refresh
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post('/api/auth/refresh', { refreshToken });
        const newToken = data.data.accessToken;

        localStorage.setItem('accessToken', newToken);
        if (data.data.refreshToken) localStorage.setItem('refreshToken', data.data.refreshToken);

        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (err) {
        processQueue(err, null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ============================================
// AUTH
// ============================================
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  refresh: (token) => api.post('/auth/refresh', { refreshToken: token }),
  me: () => api.get('/auth/me'),
  changePassword: (data) => api.post('/auth/change-password', data),
};

// ============================================
// USERS
// ============================================
export const usersService = {
  list: (params) => api.get('/users', { params }),
  get: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  deactivate: (id) => api.delete(`/users/${id}`),
  uploadAvatar: (id, file) => {
    const form = new FormData();
    form.append('avatar', file);
    return api.post(`/users/${id}/avatar`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

// ============================================
// PROPERTIES
// ============================================
export const propertiesService = {
  list: (params) => api.get('/properties', { params }),
  get: (id) => api.get(`/properties/${id}`),
  create: (data) => api.post('/properties', data),
  update: (id, data) => api.put(`/properties/${id}`, data),
  deactivate: (id) => api.delete(`/properties/${id}`),
  uploadImage: (id, file) => {
    const form = new FormData();
    form.append('image', file);
    return api.post(`/properties/${id}/image`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

// ============================================
// ASSETS
// ============================================
export const assetsService = {
  list: (params) => api.get('/assets', { params }),
  tree: (property_id) => api.get('/assets', { params: { property_id, tree: '1' } }),
  get: (id) => api.get(`/assets/${id}`),
  create: (data) => api.post('/assets', data),
  update: (id, data) => api.put(`/assets/${id}`, data),
  deactivate: (id) => api.delete(`/assets/${id}`),
  uploadManual: (id, file) => {
    const form = new FormData();
    form.append('manual', file);
    return api.post(`/assets/${id}/manual`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

// ============================================
// WORK ORDERS
// ============================================
export const workOrdersService = {
  list: (params) => api.get('/work-orders', { params }),
  get: (id) => api.get(`/work-orders/${id}`),
  create: (data) => api.post('/work-orders', data),
  update: (id, data) => api.put(`/work-orders/${id}`, data),
  assign: (id, userId) => api.put(`/work-orders/${id}/assign`, { assigned_to_user_id: userId }),
  start: (id) => api.put(`/work-orders/${id}/start`),
  complete: (id, data) => api.put(`/work-orders/${id}/complete`, data),
  close: (id, data) => api.put(`/work-orders/${id}/close`, data),
  cancel: (id, reason) => api.put(`/work-orders/${id}/cancel`, { reason }),
  uploadPhotos: (id, files, photo_type = 'progress') => {
    const form = new FormData();
    files.forEach((f) => form.append('photos', f));
    form.append('photo_type', photo_type);
    return api.post(`/work-orders/${id}/photos`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  addMaterial: (id, data) => api.post(`/work-orders/${id}/materials`, data),
};

// ============================================
// DASHBOARD
// ============================================
export const dashboardService = {
  kpis: (params) => api.get('/dashboard/kpis', { params }),
  recentWorkOrders: (params) => api.get('/dashboard/recent-work-orders', { params }),
  workOrdersByStatus: (params) => api.get('/dashboard/work-orders-by-status', { params }),
  workOrdersByPriority: (params) => api.get('/dashboard/work-orders-by-priority', { params }),
  workOrdersTrend: (params) => api.get('/dashboard/work-orders-trend', { params }),
  lowStock: (params) => api.get('/dashboard/low-stock', { params }),
};

export default api;
