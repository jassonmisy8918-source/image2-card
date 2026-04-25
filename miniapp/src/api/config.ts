import type { MiniappConfigResponse } from '@/types';

import { request } from './http';

export function fetchMiniappConfig(): Promise<MiniappConfigResponse> {
  return request<MiniappConfigResponse>({
    url: '/api/miniapp/config',
    skipAuth: true
  });
}
