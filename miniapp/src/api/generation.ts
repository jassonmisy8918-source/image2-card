import type { GenerationTask } from '@/types';
import { ENABLE_DEMO_FALLBACK } from '@/config/app';

import {
  createDemoGeneration,
  findDemoGeneration,
  isDemoId,
  listDemoGenerations,
  retryDemoGeneration
} from './demo';
import { request } from './http';
import { normalizeGenerationTask, normalizeListResponse, normalizeObjectResponse } from './normalize';

export async function createGeneration(payload: Record<string, unknown>): Promise<{ task: GenerationTask }> {
  try {
    const result = await request<GenerationTask | { task?: GenerationTask; generation?: GenerationTask }>({
      url: '/api/generations',
      method: 'POST',
      data: payload
    });
    return { task: normalizeGenerationTask(normalizeObjectResponse<GenerationTask>(result, ['task', 'generation'])) };
  } catch (error) {
    if (!ENABLE_DEMO_FALLBACK) {
      throw error;
    }

    return { task: createDemoGeneration(payload) };
  }
}

export async function fetchGeneration(id: string): Promise<{ task: GenerationTask }> {
  if (ENABLE_DEMO_FALLBACK && isDemoId(id)) {
    const demoTask = findDemoGeneration(id);
    if (demoTask) {
      return { task: demoTask };
    }
  }

  try {
    const result = await request<GenerationTask | { task?: GenerationTask; generation?: GenerationTask }>({
      url: `/api/generations/${encodeURIComponent(id)}`
    });
    return { task: normalizeGenerationTask(normalizeObjectResponse<GenerationTask>(result, ['task', 'generation'])) };
  } catch (error) {
    if (ENABLE_DEMO_FALLBACK) {
      const demoTask = findDemoGeneration(id);
      if (demoTask) {
        return { task: demoTask };
      }
    }

    throw error;
  }
}

export async function retryGeneration(id: string): Promise<{ task: GenerationTask }> {
  if (ENABLE_DEMO_FALLBACK && isDemoId(id)) {
    const demoTask = retryDemoGeneration(id);
    if (demoTask) {
      return { task: demoTask };
    }
  }

  try {
    const result = await request<GenerationTask | { task?: GenerationTask; generation?: GenerationTask }>({
      url: `/api/generations/${encodeURIComponent(id)}/retry`,
      method: 'POST'
    });
    return { task: normalizeGenerationTask(normalizeObjectResponse<GenerationTask>(result, ['task', 'generation'])) };
  } catch (error) {
    if (ENABLE_DEMO_FALLBACK) {
      const demoTask = retryDemoGeneration(id);
      if (demoTask) {
        return { task: demoTask };
      }
    }

    throw error;
  }
}

export async function fetchMyGenerations(): Promise<{ items: GenerationTask[] }> {
  try {
    const result = await request<{ items?: GenerationTask[]; data?: GenerationTask[] } | GenerationTask[]>({
      url: '/api/me/generations'
    });

    return normalizeListResponse(result, normalizeGenerationTask);
  } catch (error) {
    if (!ENABLE_DEMO_FALLBACK) {
      throw error;
    }

    return { items: listDemoGenerations() };
  }
}

