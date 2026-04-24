import type { ApiEnvelope, PaginatedData } from '@/types/api';
import type { Category, CategoryPayload, ImageType, ImageTypePayload } from '@/types/catalog';

import { http } from './http';

export async function fetchCategories(page = 1): Promise<PaginatedData<Category>> {
  const response = await http.get<ApiEnvelope<PaginatedData<Category>>>('/categories', {
    params: { page }
  });

  return response.data.data;
}

export async function saveCategory(payload: CategoryPayload, categoryId?: number): Promise<Category> {
  const response = categoryId
    ? await http.put<ApiEnvelope<{ category: Category }>>(`/categories/${categoryId}`, payload)
    : await http.post<ApiEnvelope<{ category: Category }>>('/categories', payload);

  return response.data.data.category;
}

export async function fetchImageTypes(page = 1): Promise<PaginatedData<ImageType>> {
  const response = await http.get<ApiEnvelope<PaginatedData<ImageType>>>('/image-types', {
    params: { page }
  });

  return response.data.data;
}

export async function saveImageType(payload: ImageTypePayload, imageTypeId?: number): Promise<ImageType> {
  const response = imageTypeId
    ? await http.put<ApiEnvelope<{ image_type: ImageType }>>(`/image-types/${imageTypeId}`, payload)
    : await http.post<ApiEnvelope<{ image_type: ImageType }>>('/image-types', payload);

  return response.data.data.image_type;
}
