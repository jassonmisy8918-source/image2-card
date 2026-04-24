import type { AuthSession } from '@/types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function camelizeKey(key: string): string {
  return key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

export function normalizeApiValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeApiValue(item)) as T;
  }

  if (!isPlainObject(value)) {
    return value;
  }

  const normalized: Record<string, unknown> = {};

  for (const [key, item] of Object.entries(value)) {
    const normalizedItem = normalizeApiValue(item);
    normalized[key] = normalizedItem;

    const camelKey = camelizeKey(key);
    if (!(camelKey in normalized)) {
      normalized[camelKey] = normalizedItem;
    }
  }

  return normalized as T;
}

export function normalizeAuthSession(session: AuthSession | null | undefined): AuthSession | null {
  if (!session) {
    return null;
  }

  const normalized = normalizeApiValue(session) as AuthSession;
  const sessionToken =
    normalized.sessionToken ??
    normalized.session_token ??
    normalized.accessToken ??
    normalized.access_token ??
    normalized.token;

  if (sessionToken) {
    normalized.sessionToken ??= sessionToken;
    normalized.session_token ??= sessionToken;
    normalized.accessToken ??= sessionToken;
    normalized.access_token ??= sessionToken;
    normalized.token ??= sessionToken;
  }

  const refreshToken = normalized.refreshToken ?? normalized.refresh_token;
  if (refreshToken) {
    normalized.refreshToken ??= refreshToken;
    normalized.refresh_token ??= refreshToken;
  }

  const expiresAt = normalized.expiresAt ?? normalized.expires_at;
  if (expiresAt) {
    normalized.expiresAt ??= expiresAt;
    normalized.expires_at ??= expiresAt;
  }

  const openId = normalized.openId ?? normalized.open_id;
  if (openId) {
    normalized.openId ??= openId;
    normalized.open_id ??= openId;
  }

  const unionId = normalized.unionId ?? normalized.union_id;
  if (unionId) {
    normalized.unionId ??= unionId;
    normalized.union_id ??= unionId;
  }

  return normalized;
}

export function readSessionToken(session: AuthSession | null | undefined): string | undefined {
  return normalizeAuthSession(session)?.sessionToken;
}

function readUploadIdFromObject(value: Record<string, unknown>): string | undefined {
  const nestedUpload = value.upload;
  if (isPlainObject(nestedUpload) && nestedUpload.id != null) {
    return String(nestedUpload.id);
  }

  if (value.id != null) {
    return String(value.id);
  }

  if (value.upload_id != null) {
    return String(value.upload_id);
  }

  if (value.uploadId != null) {
    return String(value.uploadId);
  }

  return undefined;
}

export function readUploadId(payload: unknown): string | undefined {
  const normalized = normalizeApiValue(payload);

  if (!isPlainObject(normalized)) {
    return undefined;
  }

  const nestedData = normalized.data;
  if (isPlainObject(nestedData)) {
    const nestedId = readUploadIdFromObject(nestedData);
    if (nestedId) {
      return nestedId;
    }
  }

  return readUploadIdFromObject(normalized);
}
