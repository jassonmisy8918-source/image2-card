import { API_BASE_URL, ENABLE_DEMO_FALLBACK } from '@/config/app';
import { AUTH_SESSION_KEY } from '@/constants/storage';
import type { AuthSession } from '@/types';

import { createDemoUpload } from './demo';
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
          if (ENABLE_DEMO_FALLBACK) {
            resolve(createDemoUpload(filePath));
            return;
          }

          reject(error);
        }
      },
      fail: (error) => {
        if (ENABLE_DEMO_FALLBACK) {
          resolve(createDemoUpload(filePath));
          return;
        }

        reject(error);
      }
    });
  });
}
