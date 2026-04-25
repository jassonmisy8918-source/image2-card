import type { ImageCategory, ImageType } from '@/types';

import { request } from './http';
import { normalizeImageCategory, normalizeImageType, normalizeListResponse } from './normalize';

export async function fetchCategoryTree(): Promise<{ items: ImageCategory[] }> {
  const result = await request<{ items?: ImageCategory[]; data?: ImageCategory[] } | ImageCategory[]>({
    url: '/api/categories/tree'
  });

  return normalizeListResponse(result, normalizeImageCategory);
}

export async function fetchImageTypes(categoryId?: string): Promise<{ items: ImageType[] }> {
  const result = await request<{ items?: ImageType[]; data?: ImageType[] } | ImageType[]>({
    url: categoryId ? `/api/image-types?category_id=${categoryId}` : '/api/image-types'
  });

  return normalizeListResponse(result, normalizeImageType);
}

export async function fetchImageType(id: string): Promise<ImageType> {
  const result = await request<ImageType>({ url: `/api/image-types/${id}` });
  return normalizeImageType(result);
}

