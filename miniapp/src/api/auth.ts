import type { AuthSession, WechatLoginRequest } from '@/types';

import { normalizeAuthSession } from './normalize';
import { request } from './http';

export function wechatLogin(payload: WechatLoginRequest): Promise<AuthSession> {
  return request<AuthSession>({
    url: '/api/wechat/login',
    method: 'POST',
    data: {
      code: payload.code,
      invite_code: payload.inviterCode
    },
    skipAuth: true
  }).then((session) => normalizeAuthSession(session) ?? {});
}
