import axios from 'axios';

import type { ApiEnvelope } from '@/types/api';
import type { AuthAdmin, AuthSession, AuthStatus, LoginPayload } from '@/types/auth';

import { http } from './http';

const ACCESS_TOKEN_STORAGE_KEY = 'images2-pro.admin.access-token';

let accessTokenCache = readAccessToken();
let sessionCache: AuthSession | null = null;
let sessionPromise: Promise<AuthSession | null> | null = null;

function readAccessToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function getAccessToken(): string | null {
  return accessTokenCache;
}

export function hasAccessToken(): boolean {
  return Boolean(getAccessToken());
}

export function setAccessToken(token: string): void {
  accessTokenCache = token;

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
  }
}

export function clearAccessToken(): void {
  accessTokenCache = null;

  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  }
}

function normalizeAdmin(admin?: AuthAdmin): AuthAdmin | undefined {
  if (!admin) {
    return undefined;
  }

  return {
    id: admin.id,
    name: admin.name,
    email: admin.email ?? undefined,
    roles: admin.roles ?? [],
    status: admin.status
  };
}

export function normalizeAuthSession(session: AuthSession | null | undefined): AuthSession | null {
  if (!session) {
    return null;
  }

  const token = session.accessToken ?? session.token ?? getAccessToken();

  return {
    ...session,
    token: token ?? undefined,
    accessToken: token ?? undefined,
    admin: normalizeAdmin(session.admin)
  };
}

export function cacheAuthSession(session: AuthSession | null | undefined): AuthSession | null {
  const normalizedSession = normalizeAuthSession(session);

  sessionCache = normalizedSession;

  const token = normalizedSession?.accessToken ?? normalizedSession?.token;

  if (token) {
    setAccessToken(token);
  }

  return normalizedSession;
}

export function getCachedAuthSession(): AuthSession | null {
  return sessionCache;
}

export function clearAuthSession(): void {
  sessionCache = null;
  sessionPromise = null;
  clearAccessToken();
}

function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0);
}

export async function resolveCurrentSession(options?: { forceRefresh?: boolean }): Promise<AuthSession | null> {
  if (!hasAccessToken()) {
    clearAuthSession();
    return null;
  }

  if (!options?.forceRefresh && sessionCache) {
    return sessionCache;
  }

  if (!options?.forceRefresh && sessionPromise) {
    return sessionPromise;
  }

  sessionPromise = fetchCurrentSession()
    .then((session) => cacheAuthSession(session))
    .catch((error: unknown) => {
      if (isUnauthorizedError(error)) {
        clearAuthSession();
        return null;
      }

      throw error;
    })
    .finally(() => {
      sessionPromise = null;
    });

  return sessionPromise;
}

export async function getAuthStatus(options?: { forceRefresh?: boolean }): Promise<AuthStatus> {
  const session = await resolveCurrentSession(options);
  return session ? 'authenticated' : 'unauthenticated';
}

export async function login(payload: LoginPayload): Promise<AuthSession> {
  const response = await http.post<ApiEnvelope<AuthSession>>('/login', payload);
  return cacheAuthSession(response.data.data) ?? {};
}

export async function fetchCurrentSession(): Promise<AuthSession> {
  const response = await http.get<ApiEnvelope<AuthSession>>('/me');
  return normalizeAuthSession(response.data.data) ?? {};
}

export async function logout(): Promise<void> {
  try {
    await http.post('/logout');
  } finally {
    clearAuthSession();
  }
}
