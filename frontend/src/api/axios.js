import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('toc_erp_token') || localStorage.getItem('smart_mall_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    const method = String(response?.config?.method || 'get').toLowerCase();
    const url = String(response?.config?.url || '');
    if (['post', 'put', 'patch', 'delete'].includes(method) && !url.includes('/notifications')) {
      window.dispatchEvent(new CustomEvent('toc:notifications-refresh'));
    }
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('toc_erp_token');
      localStorage.removeItem('toc_erp_user');
      localStorage.removeItem('smart_mall_token');
      localStorage.removeItem('smart_mall_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
