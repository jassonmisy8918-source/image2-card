export interface ImageCategory {
  id: string;
  name: string;
  summary?: string;
  icon?: string;
  typeCount?: number;
  children?: ImageCategory[];
}

export interface ImageType {
  id: string;
  categoryId?: string;
  name: string;
  summary?: string;
  description?: string;
  priceDiamonds?: number;
  processingMinutes?: number;
  tags?: string[];
  samplePrompts?: string[];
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
