import type { JsonValue } from '@/types/api';

export function parseJsonField(value: unknown): JsonValue | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value !== 'string') {
    return value as JsonValue;
  }

  return JSON.parse(value) as JsonValue;
}

export function stringifyJsonField(value: JsonValue | null | undefined): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return JSON.stringify(value, null, 2);
}

export function normalizeOptionalString(value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed ? trimmed : undefined;
}
