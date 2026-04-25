import { API_BASE_URL } from '@/config/app';
import { AUTH_SESSION_KEY } from '@/constants/storage';
import type { ApiResponse, AuthSession, RequestConfig } from '@/types';

import { normalizeAuthSession, normalizeApiValue, readSessionToken } from './normalize';

function authHeader(): Record<string, string> {
  const storedSession = uni.getStorageSync(AUTH_SESSION_KEY) as AuthSession | '';
  const session = storedSession && typeof storedSession === 'object' ? normalizeAuthSession(storedSession) : null;
  const token = readSessionToken(session);

  return token ? { Authorization: `Bearer ${token}` } : {};
}

function isApiResponse<T>(value: unknown): value is ApiResponse<T> {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'code' in value &&
      typeof (value as ApiResponse<T>).code === 'number'
  );
}

function isSuccessCode(code: number): boolean {
  return code === 0 || code === 200;
}

export function request<T>(config: RequestConfig): Promise<T> {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${API_BASE_URL}${config.url}`,
      method: config.method ?? 'GET',
      data: config.data,
      header: {
        ...(config.skipAuth ? {} : authHeader()),
        ...(config.headers ?? {})
      },
      success: (response) => {
        const body = normalizeApiValue(response.data) as ApiResponse<T> | T;

        if (response.statusCode >= 200 && response.statusCode < 300) {
          if (isApiResponse<T>(body)) {
            if (isSuccessCode(body.code)) {
              resolve((body.data ?? null) as T);
              return;
            }

            reject(new Error(body.message || '请求失败'));
            return;
          }

          resolve(body as T);
          return;
        }

        reject(new Error(isApiResponse<T>(body) ? body.message || '请求失败' : '请求失败'));
      },
      fail: reject
    });
  });
}
