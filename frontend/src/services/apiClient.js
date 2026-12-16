import axios from 'axios';

/**
 * Configured Axios client prepared for the future Laravel Sanctum / REST API.
 * During Phase 1 (frontend-only), campusFlowService uses localStorage state
 * while preserving the exact async request/response boundaries.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  timeout: 12000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('campusflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;
