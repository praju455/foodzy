import axios from 'axios';
import { getToken } from './tokenStore';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const api = axios.create({ baseURL: BASE });

// Attach Clerk JWT to every request
api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Admin API — same token, backend checks RBAC
export const adminApi = axios.create({ baseURL: BASE });

adminApi.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

