export interface ImageCategory {
  id: string;
  name: string;
  summary?: string;
  icon?: string;
  typeCount?: number;
  type_count?: number;
  children?: ImageCategory[];
}

export interface ImageType {
  id: string;
  categoryId?: string;
  category_id?: string | number;
  name: string;
  summary?: string;
  description?: string;
  priceDiamonds?: number;
  price_diamonds?: number;
  processingMinutes?: number;
  processing_minutes?: number;
  tags?: string[];
  samplePrompts?: string[];
  sample_prompts?: string[];
}

export interface GenerationTask {
  id: string;
  imageTypeId?: string;
  image_type_id?: string | number;
  imageTypeName?: string;
  image_type_name?: string;
  status: 'pending' | 'queued' | 'processing' | 'done' | 'succeeded' | 'failed' | 'cancelled';
  progress?: number;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  prompt?: string;
}

export interface GenerationHistoryItem extends GenerationTask {
  coverText: string;
}
