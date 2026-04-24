import { API_BASE_URL } from '@/config/app';
import { AUTH_SESSION_KEY } from '@/constants/storage';
import type { AuthSession } from '@/types';

import { normalizeAuthSession, normalizeApiValue, readSessionToken } from './normalize';

export function uploadImage(filePath: string): Promise<Record<string, unknown>> {
  const storedSession = uni.getStorageSync(AUTH_SESSION_KEY) as AuthSession | '';
  const session = storedSession && typeof storedSession === 'object' ? normalizeAuthSession(storedSession) : null;
  const token = readSessionToken(session);

  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `${API_BASE_URL}/api/uploads`,
      filePath,
      name: 'file',
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success: (response) => {
        try {
          resolve(normalizeApiValue(JSON.parse(response.data)) as Record<string, unknown>);
        } catch (error) {
          reject(error);
        }
      },
      fail: reject
    });
  });
}
