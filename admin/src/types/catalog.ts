import type { JsonValue } from './api';

export interface Category {
  id: number;
  parent_id: number | null;
  name: string;
  slug?: string | null;
  cover_url?: string | null;
  level: number;
  sort_order: number;
  is_enabled: boolean;
  created_at?: string;
  updated_at?: string;
  children?: Category[];
}

export interface CategoryPayload {
  parent_id?: number | null;
  name: string;
  slug?: string | null;
  cover_url?: string | null;
  sort_order?: number;
  is_enabled?: boolean;
}

export interface ImageTypeCategorySummary {
  id: number;
  name: string;
  level: number;
}

export interface ImageType {
  id: number;
  category_id: number;
  name: string;
  slug?: string | null;
  example_image_url?: string | null;
  description?: string | null;
  price_diamonds: number;
  prompt_template: string;
  output_params?: JsonValue | null;
  sort_order: number;
  is_enabled: boolean;
  created_at?: string;
  updated_at?: string;
  category?: ImageTypeCategorySummary | null;
}

export interface ImageTypePayload {
  category_id: number;
  name: string;
  example_image_url?: string | null;
  description?: string | null;
  price_diamonds: number;
  prompt_template: string;
  output_params?: JsonValue;
  sort_order?: number;
  is_enabled?: boolean;
}
