import type { GenerationTask } from '@/types';

import { request } from './http';
import { normalizeGenerationTask, normalizeListResponse, normalizeObjectResponse } from './normalize';

export async function createGeneration(payload: Record<string, unknown>): Promise<{ task: GenerationTask }> {
  const result = await request<GenerationTask | { task?: GenerationTask; generation?: GenerationTask }>({
    url: '/api/generations',
    method: 'POST',
    data: payload
  });
  return { task: normalizeGenerationTask(normalizeObjectResponse<GenerationTask>(result, ['task', 'generation'])) };
}

export async function fetchGeneration(id: string): Promise<{ task: GenerationTask }> {
  const result = await request<GenerationTask | { task?: GenerationTask; generation?: GenerationTask }>({ url: `/api/generations/${id}` });
  return { task: normalizeGenerationTask(normalizeObjectResponse<GenerationTask>(result, ['task', 'generation'])) };
}

export async function retryGeneration(id: string): Promise<{ task: GenerationTask }> {
  const result = await request<GenerationTask | { task?: GenerationTask; generation?: GenerationTask }>({
    url: `/api/generations/${id}/retry`,
    method: 'POST'
  });
  return { task: normalizeGenerationTask(normalizeObjectResponse<GenerationTask>(result, ['task', 'generation'])) };
}

export async function fetchMyGenerations(): Promise<{ items: GenerationTask[] }> {
  const result = await request<{ items?: GenerationTask[]; data?: GenerationTask[] } | GenerationTask[]>({
    url: '/api/me/generations'
  });

  return normalizeListResponse(result, normalizeGenerationTask);
}

