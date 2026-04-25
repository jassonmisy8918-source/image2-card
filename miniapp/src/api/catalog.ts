import type { ImageCategory, ImageType } from '@/types';
import { ENABLE_DEMO_FALLBACK } from '@/config/app';

import { request } from './http';
import { getDemoCategories, getDemoImageType, getDemoImageTypes, isDemoId } from './demo';
import { normalizeImageCategory, normalizeImageType, normalizeListResponse } from './normalize';

export async function fetchCategoryTree(): Promise<{ items: ImageCategory[] }> {
  try {
    const result = await request<{ items?: ImageCategory[]; data?: ImageCategory[] } | ImageCategory[]>({
      url: '/api/categories/tree'
    });

    return normalizeListResponse(result, normalizeImageCategory);
  } catch (error) {
    if (!ENABLE_DEMO_FALLBACK) {
      throw error;
    }

    return { items: getDemoCategories() };
  }
}

export async function fetchImageTypes(categoryId?: string): Promise<{ items: ImageType[] }> {
  if (ENABLE_DEMO_FALLBACK && isDemoId(categoryId)) {
    return { items: getDemoImageTypes(categoryId) };
  }

  try {
    const result = await request<{ items?: ImageType[]; data?: ImageType[] } | ImageType[]>({
      url: categoryId ? `/api/image-types?category_id=${encodeURIComponent(categoryId)}` : '/api/image-types'
    });

    return normalizeListResponse(result, normalizeImageType);
  } catch (error) {
    if (!ENABLE_DEMO_FALLBACK) {
      throw error;
    }

    return { items: getDemoImageTypes(categoryId) };
  }
}

export async function fetchImageType(id: string): Promise<ImageType> {
  if (ENABLE_DEMO_FALLBACK && isDemoId(id)) {
    const demoType = getDemoImageType(id);
    if (demoType) {
      return demoType;
    }
  }

  try {
    const result = await request<ImageType>({ url: `/api/image-types/${encodeURIComponent(id)}` });
    return normalizeImageType(result);
  } catch (error) {
    if (ENABLE_DEMO_FALLBACK) {
      const demoType = getDemoImageType(id);
      if (demoType) {
        return demoType;
      }
    }

    throw error;
  }
}

