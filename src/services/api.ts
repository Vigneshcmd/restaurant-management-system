import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto-inject simulated token from localStorage for role authentication
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('saas_restaurant_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.headers) {
    config.headers['X-CSRF-Token'] = localStorage.getItem('saas_restaurant_csrf') || 'CSRF_SECURE_TOKEN_559281';
  }
  return config;
});

// Response interceptor to self-heal when encountering expired or invalid credentials
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('saas_restaurant_token');
      localStorage.removeItem('saas_restaurant_user');
    }
    return Promise.reject(error);
  }
);

export default api;
