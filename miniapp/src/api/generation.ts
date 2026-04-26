import type { GenerationTask } from '@/types';
import { ENABLE_DEMO_FALLBACK } from '@/config/app';

import {
  cancelDemoGeneration,
  createDemoGeneration,
  deleteDemoGeneration,
  findDemoGeneration,
  isDemoId,
  listDemoGenerations,
  retryDemoGeneration
} from './demo';
import { request } from './http';
import { normalizeGenerationTask, normalizeListResponse, normalizeObjectResponse } from './normalize';

export type GenerationActionType = 'copy_task' | 'copy_prompt' | 'share' | 'save' | 'preview' | 'regenerate';

export interface GenerationActionPayload {
  action: GenerationActionType;
  generated_image_id?: number | string;
  generatedImageId?: number | string;
  result_index?: number;
  resultIndex?: number;
  channel?: string;
  scene?: string;
  client_event_id?: string;
  clientEventId?: string;
  metadata?: Record<string, unknown>;
}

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

export async function cancelGeneration(id: string, reason = '用户取消任务'): Promise<{ task: GenerationTask }> {
  if (ENABLE_DEMO_FALLBACK && isDemoId(id)) {
    const demoTask = cancelDemoGeneration(id, reason);
    if (demoTask) {
      return { task: demoTask };
    }
  }

  const result = await request<GenerationTask | { task?: GenerationTask; generation?: GenerationTask }>({
    url: `/api/generations/${encodeURIComponent(id)}/cancel`,
    method: 'POST',
    data: { reason }
  });

  return { task: normalizeGenerationTask(normalizeObjectResponse<GenerationTask>(result, ['task', 'generation'])) };
}

export async function deleteGeneration(id: string): Promise<void> {
  if (ENABLE_DEMO_FALLBACK && isDemoId(id)) {
    deleteDemoGeneration(id);
    return;
  }

  await request<Record<string, never>>({
    url: `/api/generations/${encodeURIComponent(id)}`,
    method: 'DELETE'
  });
}

export async function recordGenerationAction(id: string, payload: GenerationActionPayload): Promise<void> {
  if (ENABLE_DEMO_FALLBACK && isDemoId(id)) {
    return;
  }

  await request<Record<string, never>>({
    url: `/api/generations/${encodeURIComponent(id)}/actions`,
    method: 'POST',
    data: payload
  });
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

