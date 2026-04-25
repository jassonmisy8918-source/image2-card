export interface ImageCategory {
  id: string;
  parentId?: string;
  name: string;
  slug?: string;
  summary?: string;
  icon?: string;
  coverUrl?: string;
  typeCount?: number;
  level?: number;
  sortOrder?: number;
  isEnabled?: boolean;
  children?: ImageCategory[];
}

export interface ImageType {
  id: string;
  categoryId?: string;
  category?: ImageCategory;
  name: string;
  slug?: string;
  summary?: string;
  description?: string;
  exampleImageUrl?: string;
  priceDiamonds?: number;
  promptTemplate?: string;
  outputParams?: unknown;
  processingMinutes?: number;
  sortOrder?: number;
  isEnabled?: boolean;
  tags?: string[];
  samplePrompts?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GenerationTask {
  id: string;
  imageTypeId?: string;
  imageTypeName?: string;
  status: 'pending' | 'queued' | 'processing' | 'done' | 'succeeded' | 'failed' | 'cancelled';
  progress?: number;
  generateCount?: number;
  count?: number;
  costDiamonds?: number;
  diamonds?: number;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string;
  prompt?: string;
  inputImageUrl?: string;
  resultImages?: string[];
  generatedImages?: string[];
  storedImages?: string[];
  failureReason?: string;
}

export interface GenerationHistoryItem extends GenerationTask {
  coverText: string;
}
