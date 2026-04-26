import type { GenerationTask, ImageCategory, ImageType } from '@/types';

const DEMO_UPLOADS_KEY = 'images2pro.demo.uploads';
const DEMO_GENERATIONS_KEY = 'images2pro.demo.generations';

const demoCategories: ImageCategory[] = [
  {
    id: 'demo-category-avatar',
    name: '头像',
    icon: '头',
    summary: '适合社交头像和个人名片的本地演示分类。',
    typeCount: 2,
    sortOrder: 10,
    isEnabled: true
  },
  {
    id: 'demo-category-portrait',
    name: '写真',
    icon: '写',
    summary: '保留 Figma 双列模板结构的写真分类。',
    typeCount: 2,
    sortOrder: 20,
    isEnabled: true
  },
  {
    id: 'demo-category-id-photo',
    name: '证件照',
    icon: '证',
    summary: '用于演示证件照模板入口。',
    typeCount: 1,
    sortOrder: 30,
    isEnabled: true
  },
  {
    id: 'demo-category-guofeng',
    name: '国风',
    icon: '国',
    summary: '用于演示国风模板入口。',
    typeCount: 1,
    sortOrder: 40,
    isEnabled: true
  }
];

const demoImageTypes: ImageType[] = [
  {
    id: 'demo-type-anime-avatar',
    categoryId: 'demo-category-avatar',
    name: '动漫头像',
    summary: '上传照片，生成二次元风格头像。',
    description: '本地演示模板，不调用真实 AI 服务，失败时仍保留模板详情结构。',
    priceDiamonds: 20,
    processingMinutes: 1,
    sortOrder: 10,
    isEnabled: true,
    tags: ['头像', '二次元'],
    samplePrompts: ['清爽动漫头像', '柔和紫色背景'],
    outputParams: {
      尺寸: '1:1',
      数量: '按选择数量生成'
    }
  },
  {
    id: 'demo-type-business-avatar',
    categoryId: 'demo-category-avatar',
    name: '职业头像',
    summary: '适合工作证、简历和社交资料。',
    description: '本地兜底模板仅展示流程，不包含 COS、AI 或微信密钥。',
    priceDiamonds: 24,
    processingMinutes: 1,
    sortOrder: 20,
    isEnabled: true,
    tags: ['头像', '商务'],
    outputParams: {
      风格: '简洁正式',
      背景: '浅色'
    }
  },
  {
    id: 'demo-type-light-portrait',
    categoryId: 'demo-category-portrait',
    name: '清透写真',
    summary: '保留上传、生成、结果页链路的演示写真。',
    description: '接口失败时使用本地任务结果展示上传原图，方便走通状态页与历史页。',
    priceDiamonds: 36,
    processingMinutes: 2,
    sortOrder: 30,
    isEnabled: true,
    tags: ['写真', '清透'],
    outputParams: {
      构图: '半身',
      光线: '柔光'
    }
  },
  {
    id: 'demo-type-studio-portrait',
    categoryId: 'demo-category-portrait',
    name: '棚拍写真',
    summary: '模拟专业棚拍效果。',
    description: '本地演示态仅生成本地任务记录，不上传到真实对象存储。',
    priceDiamonds: 42,
    processingMinutes: 2,
    sortOrder: 40,
    isEnabled: true,
    tags: ['写真', '棚拍'],
    outputParams: {
      背景: '摄影棚',
      色调: '高级灰'
    }
  },
  {
    id: 'demo-type-id-photo',
    categoryId: 'demo-category-id-photo',
    name: '标准证件照',
    summary: '用于演示证件照模板选择。',
    description: '本地兜底仅用于页面链路验证，正式规格以后端返回为准。',
    priceDiamonds: 18,
    processingMinutes: 1,
    sortOrder: 50,
    isEnabled: true,
    tags: ['证件照'],
    outputParams: {
      背景: '蓝底 / 白底',
      规格: '一寸'
    }
  },
  {
    id: 'demo-type-guofeng',
    categoryId: 'demo-category-guofeng',
    name: '国风头像',
    summary: '水墨与古风元素的头像演示模板。',
    description: '用于离线演示从分类到生成结果的完整链路。',
    priceDiamonds: 28,
    processingMinutes: 1,
    sortOrder: 60,
    isEnabled: true,
    tags: ['国风', '头像'],
    outputParams: {
      风格: '水墨',
      配色: '淡紫'
    }
  }
];

function cloneCategory(item: ImageCategory): ImageCategory {
  return {
    ...item,
    children: item.children?.map(cloneCategory) ?? []
  };
}

function cloneImageType(item: ImageType): ImageType {
  const category = demoCategories.find((categoryItem) => categoryItem.id === item.categoryId);

  return {
    ...item,
    category: item.category ?? (category ? cloneCategory(category) : undefined),
    tags: [...(item.tags ?? [])],
    samplePrompts: [...(item.samplePrompts ?? [])]
  };
}

function readRecord(key: string): Record<string, string> {
  try {
    const value = uni.getStorageSync(key);
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, string>;
    }
  } catch {
    return {};
  }

  return {};
}

function writeRecord(key: string, value: Record<string, string>) {
  try {
    uni.setStorageSync(key, value);
  } catch {
    // Storage can be unavailable in some preview contexts; demo fallback should stay non-blocking.
  }
}

function readTasks(): GenerationTask[] {
  try {
    const value = uni.getStorageSync(DEMO_GENERATIONS_KEY);
    return Array.isArray(value) ? value.map((item) => ({ ...(item as GenerationTask) })) : [];
  } catch {
    return [];
  }
}

function writeTasks(items: GenerationTask[]) {
  try {
    uni.setStorageSync(DEMO_GENERATIONS_KEY, items);
  } catch {
    // Keep the in-memory response usable even when storage is unavailable.
  }
}

function nowText(): string {
  const value = new Date();
  const pad = (input: number) => String(input).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

function readPayloadField(payload: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    const value = payload[key];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return undefined;
}

function readPayloadString(payload: Record<string, unknown>, keys: string[]): string {
  const value = readPayloadField(payload, keys);
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  return typeof value === 'string' ? value : '';
}

function readGenerateCount(payload: Record<string, unknown>): number {
  const inputParams = payload.input_params ?? payload.inputParams;
  const nestedCount =
    inputParams && typeof inputParams === 'object' && !Array.isArray(inputParams)
      ? (inputParams as Record<string, unknown>).count
      : undefined;
  const countValue = readPayloadField(payload, ['generate_count', 'generateCount', 'count']) ?? nestedCount;
  const count = typeof countValue === 'number' ? countValue : Number(countValue);

  return [1, 2, 4].includes(count) ? count : 1;
}

function lookupUploadPath(uploadId: string): string {
  if (!uploadId) {
    return '';
  }

  return readRecord(DEMO_UPLOADS_KEY)[uploadId] ?? '';
}

function persistTask(task: GenerationTask): GenerationTask {
  const tasks = readTasks().filter((item) => String(item.id) !== String(task.id));
  const nextTasks = [task, ...tasks].slice(0, 20);
  writeTasks(nextTasks);
  return { ...task };
}

export function isDemoId(id?: string | number | null): boolean {
  return typeof id === 'string' && id.startsWith('demo-');
}

export function getDemoCategories(): ImageCategory[] {
  return demoCategories.map(cloneCategory);
}

export function getDemoImageTypes(categoryId?: string): ImageType[] {
  return demoImageTypes
    .filter((item) => !categoryId || String(item.categoryId) === String(categoryId))
    .sort((first, second) => Number(first.sortOrder ?? 0) - Number(second.sortOrder ?? 0))
    .map(cloneImageType);
}

export function getDemoImageType(id: string): ImageType | null {
  const match = demoImageTypes.find((item) => String(item.id) === String(id));
  return match ? cloneImageType(match) : null;
}

export function createDemoUpload(filePath: string): Record<string, unknown> {
  const id = String(Date.now());
  const uploads = readRecord(DEMO_UPLOADS_KEY);
  uploads[id] = filePath;
  writeRecord(DEMO_UPLOADS_KEY, uploads);

  return {
    id,
    upload_id: id,
    uploadId: id,
    url: filePath,
    local_path: filePath
  };
}

export function findDemoGeneration(id: string): GenerationTask | null {
  return readTasks().find((item) => String(item.id) === String(id)) ?? null;
}

export function createDemoGeneration(payload: Record<string, unknown>): GenerationTask {
  const imageTypeId = readPayloadString(payload, ['image_type_id', 'imageTypeId']) || demoImageTypes[0].id;
  const uploadId = readPayloadString(payload, ['upload_id', 'uploadId']);
  const sourcePath = readPayloadString(payload, ['source_path', 'sourcePath']) || lookupUploadPath(uploadId);
  const generateCount = readGenerateCount(payload);
  const imageType = getDemoImageType(imageTypeId) ?? cloneImageType(demoImageTypes[0]);
  const timestamp = nowText();
  const task: GenerationTask = {
    id: `demo-task-${Date.now()}`,
    imageTypeId: imageType.id,
    imageTypeName: imageType.name,
    status: 'succeeded',
    progress: 100,
    generateCount,
    count: generateCount,
    costDiamonds: Number(imageType.priceDiamonds ?? 0) * generateCount,
    diamonds: Number(imageType.priceDiamonds ?? 0) * generateCount,
    createdAt: timestamp,
    updatedAt: timestamp,
    completedAt: timestamp,
    prompt: '本地演示生成',
    inputImageUrl: sourcePath,
    resultImages: sourcePath ? [sourcePath] : [],
    generatedImages: [],
    storedImages: []
  };

  return persistTask(task);
}

export function retryDemoGeneration(id: string): GenerationTask | null {
  const source = findDemoGeneration(id);
  if (!source) {
    return null;
  }

  return createDemoGeneration({
    imageTypeId: source.imageTypeId,
    count: source.generateCount ?? source.count ?? 1,
    sourcePath: source.inputImageUrl
  });
}

export function cancelDemoGeneration(id: string, reason = '用户取消任务'): GenerationTask | null {
  const source = findDemoGeneration(id);
  if (!source || !['pending', 'queued', 'processing'].includes(source.status)) {
    return null;
  }

  const timestamp = nowText();

  return persistTask({
    ...source,
    status: 'cancelled',
    progress: source.progress ?? 0,
    failureReason: reason,
    updatedAt: timestamp,
    completedAt: timestamp
  });
}

export function deleteDemoGeneration(id: string): boolean {
  const tasks = readTasks();
  const nextTasks = tasks.filter((item) => String(item.id) !== String(id));
  writeTasks(nextTasks);

  return nextTasks.length !== tasks.length;
}

export function listDemoGenerations(): GenerationTask[] {
  return readTasks();
}
