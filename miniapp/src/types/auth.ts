import type { UserProfile } from './user';

export interface WechatLoginRequest {
  code: string;
  inviterCode?: string;
}

export interface AuthSession {
  token?: string;
  sessionToken?: string;
  session_token?: string;
  accessToken?: string;
  access_token?: string;
  refreshToken?: string;
  refresh_token?: string;
  expiresAt?: string;
  expires_at?: string;
  openId?: string;
  open_id?: string;
  unionId?: string;
  union_id?: string;
  user?: UserProfile;
}
