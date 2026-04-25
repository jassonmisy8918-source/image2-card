import type { AuthSession, WechatLoginRequest } from '@/types';

import { normalizeAuthSession, normalizeObjectResponse } from './normalize';
import { request } from './http';

export function wechatLogin(payload: WechatLoginRequest): Promise<AuthSession> {
  return request<AuthSession | { session?: AuthSession; auth?: AuthSession }>({
    url: '/api/wechat/login',
    method: 'POST',
    data: {
      code: payload.code,
      invite_code: payload.inviterCode
    },
    skipAuth: true
  }).then((session) => normalizeAuthSession(normalizeObjectResponse<AuthSession>(session, ['session', 'auth'])) ?? {});
}
