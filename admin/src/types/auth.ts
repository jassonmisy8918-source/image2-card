export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthAdmin {
  id: number | string;
  name: string;
  email?: string | null;
  roles?: string[];
  status?: string;
}

export interface AuthSession {
  token?: string;
  accessToken?: string;
  expiresAt?: string;
  admin?: AuthAdmin;
}

export type AuthStatus = 'authenticated' | 'unauthenticated';
