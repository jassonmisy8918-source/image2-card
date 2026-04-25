import axios from 'axios';

import { clearAuthSession, getAccessToken } from './auth';
import type { ApiValidationEnvelope } from '@/types/api';

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/admin',
  timeout: 10000
});

http.interceptors.request.use((config) => {
  const token = getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAuthSession();
      unauthorizedHandler?.();
    }

    return Promise.reject(error);
  }
);

export function registerUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandler = handler;

  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

export function getApiErrorMessage(error: unknown, fallbackMessage = 'Request failed'): string {
  if (axios.isAxiosError<unknown>(error)) {
    if (!error.response) {
      return 'Unable to reach the admin API. Check your network connection and server status.';
    }

    const responseData = error.response?.data;
    if (typeof responseData === 'string' && responseData.trim()) {
      return responseData.trim();
    }

    const envelope = responseData && typeof responseData === 'object' ? (responseData as ApiValidationEnvelope) : undefined;
    const nestedData = envelope?.data;
    const nestedErrors =
      nestedData && typeof nestedData === 'object' && 'errors' in nestedData
        ? (nestedData as { errors?: ApiValidationEnvelope['errors'] }).errors
        : undefined;
    const nestedMessage =
      nestedData && typeof nestedData === 'object' && 'message' in nestedData
        ? (nestedData as { message?: unknown }).message
        : undefined;
    const fieldErrors = envelope?.errors ?? nestedErrors;
    const firstFieldError = fieldErrors ? Object.values(fieldErrors)[0] : undefined;

    if (Array.isArray(firstFieldError) && firstFieldError[0]) {
      return firstFieldError[0];
    }

    if (typeof firstFieldError === 'string' && firstFieldError) {
      return firstFieldError;
    }

    if (typeof envelope?.message === 'string' && envelope.message) {
      return envelope.code ? `${envelope.message}（${envelope.code}）` : envelope.message;
    }

    if (typeof nestedMessage === 'string' && nestedMessage) {
      return nestedMessage;
    }

    if (error.response?.status === 401) {
      return 'Login has expired or is invalid. Please sign in again.';
    }

    if (error.response?.status === 403) {
      return 'You do not have permission to access this admin page.';
    }

    if (error.response?.status === 422) {
      return 'Submitted data is invalid. Please check the form and try again.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}
