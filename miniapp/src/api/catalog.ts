import type { ImageCategory, ImageType } from '@/types';

import { request } from './http';

export function fetchCategoryTree(): Promise<{ items: ImageCategory[] }> {
  return request({ url: '/api/categories/tree' });
}

export function fetchImageTypes(categoryId?: string): Promise<{ data?: ImageType[]; items?: ImageType[] }> {
  return request({
    url: categoryId ? `/api/image-types?category_id=${categoryId}` : '/api/image-types'
  });
}

export function fetchImageType(id: string): Promise<ImageType> {
  return request({ url: `/api/image-types/${id}` });
}

