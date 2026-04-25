import type { MiniappConfigResponse, MiniappRuntimeConfigPatch } from '@/types';

import { request } from './http';
import { normalizeObjectResponse } from './normalize';

export async function fetchMiniappConfig(): Promise<MiniappConfigResponse> {
  const result = await request<MiniappConfigResponse | MiniappRuntimeConfigPatch>({
    url: '/api/miniapp/config',
    skipAuth: true
  });

  return {
    config: normalizeObjectResponse<MiniappRuntimeConfigPatch>(result, ['config'])
  };
}
