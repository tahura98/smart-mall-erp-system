import axios from 'axios';

const isLocalHost = () => {
  if (import.meta.env.DEV) return true;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
};

export function resolveApiBaseUrl() {
  const raw = String(import.meta.env.VITE_API_URL || '').trim();
  if (raw) {
    const clean = raw.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }

  if (isLocalHost()) {
    return import.meta.env.DEV ? '/api' : 'http://127.0.0.1:8000/api';
  }

  console.error(
    '[TOC ERP] VITE_API_URL is not configured for production. Please set VITE_API_URL in your deployment environment variables.'
  );
  return '/api';
}

export function getBackendOrigin() {
  const raw = String(import.meta.env.VITE_API_URL || '').trim();
  if (raw) {
    return raw.replace(/\/+$/, '').replace(/\/api$/i, '');
  }

  if (isLocalHost()) {
    return import.meta.env.DEV ? '' : 'http://127.0.0.1:8000';
  }

  return '';
}

export function resolveStorageUrl(filePath) {
  if (!filePath) return null;
  const value = String(filePath).trim();
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const cleanRelative = value.replace(/^\/?(storage\/)?/, '');
  const storagePath = `/storage/${cleanRelative}`;
  const origin = getBackendOrigin();
  return origin ? `${origin}${storagePath}` : storagePath;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 10000,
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
    if (!error.response) {
      error.isNetworkOrTimeoutError = true;
      error.userMessage =
        error.code === 'ECONNABORTED'
          ? 'Server request timed out after 10 seconds. Please check if the backend API is running.'
          : 'Cannot connect to server. Please check if the backend API is running.';
    } else if (error.response.status >= 502 && error.response.status <= 504) {
      error.userMessage = 'Backend API server is unreachable. Please check if Laravel is running on port 8000.';
    } else if (
      error.response.status >= 500 &&
      typeof error.response.data === 'string'
    ) {
      error.userMessage = 'Backend server error or API unreachable. Please ensure Laravel and MySQL are running.';
    }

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
