import type { GenerationTask } from '@/types';

import { request } from './http';
import { normalizeGenerationTask, normalizeListResponse } from './normalize';

export async function createGeneration(payload: Record<string, unknown>): Promise<{ task: GenerationTask }> {
  const result = await request<{ task: GenerationTask }>({ url: '/api/generations', method: 'POST', data: payload });
  return { task: normalizeGenerationTask(result.task) };
}

export async function fetchGeneration(id: string): Promise<{ task: GenerationTask }> {
  const result = await request<{ task: GenerationTask }>({ url: `/api/generations/${id}` });
  return { task: normalizeGenerationTask(result.task) };
}

export async function retryGeneration(id: string): Promise<{ task: GenerationTask }> {
  const result = await request<{ task: GenerationTask }>({ url: `/api/generations/${id}/retry`, method: 'POST' });
  return { task: normalizeGenerationTask(result.task) };
}

export async function fetchMyGenerations(): Promise<{ items: GenerationTask[] }> {
  const result = await request<{ items?: GenerationTask[]; data?: GenerationTask[] } | GenerationTask[]>({
    url: '/api/me/generations'
  });

  return normalizeListResponse(result, normalizeGenerationTask);
}

