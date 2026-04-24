import type { GenerationTask } from '@/types';

import { request } from './http';

export function createGeneration(payload: Record<string, unknown>): Promise<{ task: GenerationTask }> {
  return request({ url: '/api/generations', method: 'POST', data: payload });
}

export function fetchGeneration(id: string): Promise<{ task: GenerationTask }> {
  return request({ url: `/api/generations/${id}` });
}

export function fetchMyGenerations(): Promise<{ data?: GenerationTask[]; items?: GenerationTask[] }> {
  return request({ url: '/api/me/generations' });
}

