import axios from 'axios';
import type { ApiError } from '../types';

export const TOKEN_KEY = 'stridesync_token';

// In production VITE_API_URL points at the API origin (e.g. https://stridesync-api.onrender.com).
// In dev it is unset and requests go through the Vite proxy.
export const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

const api = axios.create({ baseURL: `${API_ORIGIN}/api` });

// Uploaded files live on the API host; client assets such as /images/... stay relative.
export function assetUrl(path: string): string {
  return path.startsWith('/uploads/') ? `${API_ORIGIN}${path}` : path;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

// A 401 on an authenticated request means the session is no longer valid.
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError<ApiError>(error)) {
    return error.response?.data?.message ?? (error.response ? fallback : 'Cannot reach the server.');
  }
  return fallback;
}

export function getErrorField(error: unknown): string | undefined {
  return axios.isAxiosError<ApiError>(error) ? error.response?.data?.field : undefined;
}

export default api;
