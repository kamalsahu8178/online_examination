import axios from 'axios';
import { mockApiAdapter } from '../mock/mockApiAdapter';

const apiBaseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const useMockApi = import.meta.env.VITE_USE_MOCK !== 'false';

const api = axios.create({
  baseURL: apiBaseURL,
  headers: {
    'Content-Type': 'application/json'
  },
  ...(useMockApi ? { adapter: mockApiAdapter } : {})
});

// Request interceptor: attach access token
api.interceptors.request.use(
  (config) => {
    const tokens = JSON.parse(localStorage.getItem('exam_portal_tokens') || '{}');
    if (tokens?.accessToken) {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 token expiration and refresh automatically
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const tokens = JSON.parse(localStorage.getItem('exam_portal_tokens') || '{}');
        if (tokens?.refreshToken) {
          const res = await api.post('/auth/refresh-token', {
            refreshToken: tokens.refreshToken
          });
          const newAccessToken = res.data.data.accessToken;
          tokens.accessToken = newAccessToken;
          localStorage.setItem('exam_portal_tokens', JSON.stringify(tokens));

          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        }
      } catch {
        localStorage.removeItem('exam_portal_tokens');
        localStorage.removeItem('exam_portal_user');
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
