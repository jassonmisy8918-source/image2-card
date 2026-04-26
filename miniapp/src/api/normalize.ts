import type {
  AdRewardProfile,
  AuthSession,
  BalanceOverview,
  DiamondLedgerItem,
  GenerationTask,
  ImageCategory,
  ImageType,
  InviteInfo,
  OrderRecord,
  RechargeOrderResult,
  RechargePackage,
  RechargeRecord,
  RewardRecord,
  SupportTicket,
  UserProfile,
  WechatPaymentParams
} from '@/types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function camelizeKey(key: string): string {
  return key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

export function normalizeApiValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeApiValue(item)) as T;
  }

  if (!isPlainObject(value)) {
    return value;
  }

  const normalized: Record<string, unknown> = {};

  for (const [key, item] of Object.entries(value)) {
    const normalizedItem = normalizeApiValue(item);
    normalized[key] = normalizedItem;

    const camelKey = camelizeKey(key);
    if (!(camelKey in normalized)) {
      normalized[camelKey] = normalizedItem;
    }
  }

  return normalized as T;
}

export function normalizeAuthSession(session: AuthSession | null | undefined): AuthSession | null {
  if (!session) {
    return null;
  }

  const normalized = normalizeApiValue(session) as AuthSession;
  const sessionToken =
    normalized.sessionToken ??
    normalized.session_token ??
    normalized.accessToken ??
    normalized.access_token ??
    normalized.token;

  if (sessionToken) {
    normalized.sessionToken ??= sessionToken;
    normalized.session_token ??= sessionToken;
    normalized.accessToken ??= sessionToken;
    normalized.access_token ??= sessionToken;
    normalized.token ??= sessionToken;
  }

  const refreshToken = normalized.refreshToken ?? normalized.refresh_token;
  if (refreshToken) {
    normalized.refreshToken ??= refreshToken;
    normalized.refresh_token ??= refreshToken;
  }

  const expiresAt = normalized.expiresAt ?? normalized.expires_at;
  if (expiresAt) {
    normalized.expiresAt ??= expiresAt;
    normalized.expires_at ??= expiresAt;
  }

  const openId = normalized.openId ?? normalized.open_id;
  if (openId) {
    normalized.openId ??= openId;
    normalized.open_id ??= openId;
  }

  const unionId = normalized.unionId ?? normalized.union_id;
  if (unionId) {
    normalized.unionId ??= unionId;
    normalized.union_id ??= unionId;
  }

  const user = normalizeUserProfile(normalized.user);
  if (user) {
    normalized.user = user;
  }

  return normalized;
}

export function readSessionToken(session: AuthSession | null | undefined): string | undefined {
  return normalizeAuthSession(session)?.sessionToken;
}

function readUploadIdFromObject(value: Record<string, unknown>): string | undefined {
  const nestedUpload = value.upload;
  if (isPlainObject(nestedUpload) && nestedUpload.id != null) {
    return String(nestedUpload.id);
  }

  if (value.id != null) {
    return String(value.id);
  }

  if (value.upload_id != null) {
    return String(value.upload_id);
  }

  if (value.uploadId != null) {
    return String(value.uploadId);
  }

  return undefined;
}

export function readUploadId(payload: unknown): string | undefined {
  const normalized = normalizeApiValue(payload);

  if (!isPlainObject(normalized)) {
    return undefined;
  }

  const nestedData = normalized.data;
  if (isPlainObject(nestedData)) {
    const nestedId = readUploadIdFromObject(nestedData);
    if (nestedId) {
      return nestedId;
    }
  }

  return readUploadIdFromObject(normalized);
}

export function normalizeListResponse<T>(
  payload: { items?: T[]; data?: T[] } | T[] | null | undefined,
  normalizeItem: (item: T) => T
): { items: T[] } {
  const normalized = normalizeApiValue(payload);
  const nested = isPlainObject(normalized) && isPlainObject(normalized.data) ? normalized.data : normalized;
  const source = Array.isArray(nested)
    ? nested
    : isPlainObject(nested)
      ? (firstArrayValue(nested, ['items', 'data', 'list', 'records', 'rows', 'result']) as T[])
      : [];
  return {
    items: source.map((item) => normalizeItem(normalizeApiValue(item)))
  };
}

export function normalizeObjectResponse<T>(payload: unknown, candidateKeys: string[] = []): T {
  const normalized = normalizeApiValue(payload);

  if (!isPlainObject(normalized)) {
    return normalized as T;
  }

  for (const key of candidateKeys) {
    const value = normalized[key];
    if (isPlainObject(value)) {
      return value as T;
    }
  }

  const data = normalized.data;
  if (isPlainObject(data)) {
    for (const key of candidateKeys) {
      const value = data[key];
      if (isPlainObject(value)) {
        return value as T;
      }
    }

    return data as T;
  }

  return normalized as T;
}

function readNumber(value: unknown, fallback = 0): number {
  const numberValue = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function readString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function readStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length > 0) : [];
}

function firstArrayValue(source: Record<string, unknown>, keys: string[]): unknown[] {
  for (const key of keys) {
    const value = source[key];
    if (Array.isArray(value)) {
      return value;
    }
  }

  return [];
}

function readImageUrl(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }

  if (isPlainObject(value)) {
    return readString(value.url ?? value.imageUrl ?? value.image_url ?? value.path ?? value.fileUrl ?? value.file_url);
  }

  return '';
}

function collectImageUrls(value: unknown): string[] {
  if (!Array.isArray(value)) {
    const singleUrl = readImageUrl(value);
    return singleUrl ? [singleUrl] : [];
  }

  return value
    .map(readImageUrl)
    .filter((url, index, all): url is string => url.length > 0 && all.indexOf(url) === index);
}

function normalizeGenerationStatus(value: unknown): GenerationTask['status'] {
  const status = readString(value, 'pending').toLowerCase();
  const map: Record<string, GenerationTask['status']> = {
    pending: 'pending',
    waiting: 'pending',
    queued: 'queued',
    queueing: 'queued',
    processing: 'processing',
    running: 'processing',
    generating: 'processing',
    done: 'done',
    success: 'succeeded',
    succeeded: 'succeeded',
    completed: 'succeeded',
    finished: 'succeeded',
    failed: 'failed',
    error: 'failed',
    cancelled: 'cancelled',
    canceled: 'cancelled'
  };

  return map[status] ?? 'pending';
}

export function normalizeUserProfile(input?: UserProfile | null): UserProfile | null {
  if (!input) {
    return null;
  }

  const source = normalizeObjectResponse<UserProfile>(input, ['user', 'profile']);
  const inviteCode = readString(source.inviteCode ?? source.inviterCode);

  return {
    id: source.id ?? '',
    nickname: source.nickname ?? null,
    avatarUrl: readString(source.avatarUrl),
    mobile: source.mobile,
    inviterCode: readString(source.inviterCode ?? inviteCode),
    inviteCode,
    inviteCount: readNumber(source.inviteCount),
    diamondBalance: readNumber(source.diamondBalance),
    status: source.status
  };
}

export function normalizeImageCategory(input: ImageCategory): ImageCategory {
  const source = normalizeObjectResponse<ImageCategory & Record<string, unknown>>(input, ['category']);

  return {
    id: String(source.id ?? ''),
    parentId: source.parentId != null ? String(source.parentId) : undefined,
    slug: readString(source.slug),
    name: readString(source.name, '分类'),
    summary: readString(source.summary),
    icon: readString(source.icon),
    coverUrl: readImageUrl(source.coverUrl),
    typeCount: readNumber(source.typeCount),
    level: readNumber(source.level),
    sortOrder: readNumber(source.sortOrder),
    isEnabled: readBoolean(source.isEnabled, true),
    children: Array.isArray(source.children) ? source.children.map(normalizeImageCategory) : []
  };
}

export function normalizeImageType(input: ImageType): ImageType {
  const source = normalizeObjectResponse<ImageType & Record<string, unknown>>(input, [
    'imageType',
    'image_type',
    'template',
    'type'
  ]);

  return {
    id: String(source.id ?? ''),
    categoryId: source.categoryId != null ? String(source.categoryId) : undefined,
    category: isPlainObject(source.category) ? normalizeImageCategory(source.category as ImageCategory) : undefined,
    name: readString(source.name ?? source.title, '图片模板'),
    slug: readString(source.slug),
    summary: readString(source.summary),
    description: readString(source.description ?? source.desc),
    exampleImageUrl: readImageUrl(
      source.exampleImageUrl ?? source.coverUrl ?? source.imageUrl ?? source.previewUrl ?? source.thumbnailUrl
    ),
    priceDiamonds: readNumber(source.priceDiamonds ?? source.diamonds ?? source.costDiamonds),
    promptTemplate: readString(source.promptTemplate),
    outputParams: source.outputParams,
    processingMinutes: readNumber(source.processingMinutes),
    sortOrder: readNumber(source.sortOrder),
    isEnabled: readBoolean(source.isEnabled, true),
    tags: readStringArray(source.tags),
    samplePrompts: readStringArray(source.samplePrompts),
    createdAt: readString(source.createdAt),
    updatedAt: readString(source.updatedAt)
  };
}

export function normalizeGenerationTask(input: GenerationTask): GenerationTask {
  const source = normalizeObjectResponse<GenerationTask & Record<string, unknown>>(input, ['task', 'generation']);
  const resultImages = [
    ...collectImageUrls(source.resultImages),
    ...collectImageUrls(source.generatedImages),
    ...collectImageUrls(source.storedImages),
    ...collectImageUrls(source.images),
    ...collectImageUrls(source.outputs),
    ...collectImageUrls(source.resultImageUrl),
    ...collectImageUrls(source.resultUrl),
    ...collectImageUrls(source.outputImageUrl),
    ...collectImageUrls(source.outputUrl),
    ...collectImageUrls(source.imageUrl)
  ].filter((url, index, all) => all.indexOf(url) === index);
  const status = normalizeGenerationStatus(source.status);

  return {
    id: String(source.id ?? ''),
    imageTypeId: source.imageTypeId != null ? String(source.imageTypeId) : undefined,
    imageTypeName: readString(source.imageTypeName ?? source.typeName ?? source.templateName),
    status,
    progress: status === 'done' || status === 'succeeded' ? 100 : readNumber(source.progress),
    generateCount: readNumber(source.generateCount ?? source.count, resultImages.length),
    count: readNumber(source.count ?? source.generateCount, resultImages.length),
    costDiamonds: readNumber(source.costDiamonds ?? source.diamonds),
    diamonds: readNumber(source.diamonds ?? source.costDiamonds),
    createdAt: readString(source.createdAt),
    updatedAt: readString(source.updatedAt),
    completedAt: readString(source.completedAt),
    prompt: readString(source.prompt),
    inputImageUrl: readImageUrl(source.inputImageUrl ?? source.inputUrl ?? source.sourceImageUrl ?? source.sourceUrl),
    resultImages,
    generatedImages: collectImageUrls(source.generatedImages),
    storedImages: collectImageUrls(source.storedImages),
    failureReason: readString(source.failureReason ?? source.errorMessage ?? source.message)
  };
}

export function normalizeRechargePackage(input: RechargePackage): RechargePackage {
  const source = normalizeApiValue(input) as RechargePackage & Record<string, unknown>;
  const amountCents =
    source.amountCents ??
    source.priceCents ??
    source.totalCents ??
    (source.amount != null ? readNumber(source.amount) * 100 : undefined) ??
    (source.price != null ? readNumber(source.price) * 100 : undefined);
  const status = readString(source.status);

  return {
    id: source.id,
    name: readString(source.name ?? source.title ?? source.packageName, '充值套餐'),
    diamonds: readNumber(source.diamonds ?? source.diamondAmount ?? source.amountDiamonds ?? source.points ?? source.credits),
    bonusDiamonds: readNumber(source.bonusDiamonds ?? source.bonus ?? source.giftDiamonds),
    amountCents: readNumber(amountCents),
    description: source.description ?? null,
    isEnabled: readBoolean(source.isEnabled ?? source.enabled, status ? status !== 'disabled' : true)
  };
}

export function normalizeWechatPaymentParams(input?: WechatPaymentParams | null): WechatPaymentParams | null {
  if (!input) {
    return null;
  }

  const source = normalizeApiValue(input) as WechatPaymentParams;
  const timeStamp = readString(source.timeStamp);
  const nonceStr = readString(source.nonceStr);
  const packageValue = readString(source.package);
  const signType = readString(source.signType);
  const paySign = readString(source.paySign);

  if (!timeStamp || !nonceStr || !packageValue || !signType || !paySign) {
    return null;
  }

  return {
    timeStamp,
    nonceStr,
    package: packageValue,
    signType,
    paySign
  };
}

export function normalizeOrderRecord(input: OrderRecord): OrderRecord {
  const source = normalizeApiValue(input) as OrderRecord & Record<string, unknown>;
  const amountCents =
    source.amountCents ??
    source.totalCents ??
    source.priceCents ??
    (source.amount != null ? readNumber(source.amount) * 100 : undefined);

  return {
    id: source.id,
    orderNo: readString(source.orderNo, String(source.id ?? '')),
    title: readString(source.title ?? source.subject),
    packageName: readString(source.packageName ?? source.packageTitle ?? source.title),
    amount: source.amount != null ? readNumber(source.amount) : undefined,
    amountCents: amountCents != null ? readNumber(amountCents) : undefined,
    diamonds: readNumber(source.diamonds ?? source.diamondAmount),
    status: readString(source.status ?? source.paymentStatus, 'pending'),
    prepayId: readString(source.prepayId),
    transactionId: readString(source.transactionId ?? source.wechatTransactionId),
    refundStatus: readString(source.refundStatus),
    refundReason: readString(source.refundReason),
    paidAt: readString(source.paidAt),
    closedAt: readString(source.closedAt),
    refundRequestedAt: readString(source.refundRequestedAt),
    refundedAt: readString(source.refundedAt),
    createdAt: readString(source.createdAt ?? source.paidAt),
    updatedAt: readString(source.updatedAt)
  };
}

export function normalizeRechargeRecord(input: RechargeRecord): RechargeRecord {
  const source = normalizeApiValue(input) as RechargeRecord & Record<string, unknown>;
  const amountCents =
    source.amountCents ??
    source.totalCents ??
    source.priceCents ??
    (source.amount != null ? readNumber(source.amount) * 100 : undefined);

  return {
    id: source.id,
    orderNo: readString(source.orderNo),
    packageName: readString(source.packageName ?? source.packageTitle ?? source.title, '充值到账'),
    title: readString(source.title),
    diamonds: readNumber(source.diamonds ?? source.diamondAmount),
    amount: source.amount != null ? readNumber(source.amount) : undefined,
    amountCents: amountCents != null ? readNumber(amountCents) : undefined,
    status: readString(source.status, 'pending'),
    paidAt: readString(source.paidAt),
    closedAt: readString(source.closedAt),
    refundedAt: readString(source.refundedAt),
    createdAt: readString(source.createdAt ?? source.paidAt),
    updatedAt: readString(source.updatedAt)
  };
}

export function normalizeRewardRecord(input: RewardRecord): RewardRecord {
  const source = normalizeApiValue(input) as RewardRecord;

  return {
    id: source.id,
    title: readString(source.title, '奖励记录'),
    type: source.type,
    rewardDiamonds: readNumber(source.rewardDiamonds ?? source.diamonds),
    diamonds: readNumber(source.diamonds ?? source.rewardDiamonds),
    createdAt: source.createdAt,
    status: readString(source.status, 'granted')
  };
}

export function normalizeSupportTicket(input: SupportTicket): SupportTicket {
  const source = normalizeApiValue(input) as SupportTicket & Record<string, unknown>;

  return {
    id: source.id,
    userId: source.userId,
    category: readString(source.category, 'other') as SupportTicket['category'],
    status: readString(source.status, 'open') as SupportTicket['status'],
    priority: readString(source.priority, 'normal') as SupportTicket['priority'],
    subject: readString(source.subject),
    content: readString(source.content),
    contact: readString(source.contact) || null,
    relatedType: readString(source.relatedType) as SupportTicket['relatedType'],
    relatedId: source.relatedId ?? null,
    clientContext: source.clientContext,
    adminReply: readString(source.adminReply) || null,
    handledAt: readString(source.handledAt),
    closedAt: readString(source.closedAt),
    createdAt: readString(source.createdAt),
    updatedAt: readString(source.updatedAt)
  };
}

type RawRechargeOrderResult = RechargeOrderResult & {
  payParams?: WechatPaymentParams;
  payment?: WechatPaymentParams;
};

export function normalizeRechargeOrderResult(input: RawRechargeOrderResult): RechargeOrderResult {
  const source = normalizeApiValue(input) as RawRechargeOrderResult;
  const payment =
    normalizeWechatPaymentParams(source.paymentParams) ??
    normalizeWechatPaymentParams(source.payParams) ??
    normalizeWechatPaymentParams(source.payment);

  return {
    order: source.order ? normalizeOrderRecord(source.order) : undefined,
    paymentParams: payment ?? undefined
  };
}

export function normalizeBalanceOverview(input: BalanceOverview): BalanceOverview {
  const source = normalizeApiValue(input) as BalanceOverview;

  return {
    diamonds: readNumber(source.diamonds),
    cashBalance: readNumber(source.cashBalance),
    couponCount: readNumber(source.couponCount)
  };
}

export function normalizeDiamondLedgerItem(input: DiamondLedgerItem): DiamondLedgerItem {
  const source = normalizeApiValue(input) as DiamondLedgerItem & Record<string, unknown>;

  return {
    id: String(source.id),
    title: readString(source.title ?? source.remark ?? source.description),
    change: readNumber(source.change ?? source.amount),
    amount: readNumber(source.amount ?? source.change),
    balanceAfter: source.balanceAfter != null ? readNumber(source.balanceAfter) : undefined,
    createdAt: readString(source.createdAt),
    source: readString(source.source ?? source.type) as DiamondLedgerItem['source']
  };
}

export function normalizeAdRewardProfile(input: AdRewardProfile): AdRewardProfile {
  const source = normalizeApiValue(input) as AdRewardProfile & Record<string, unknown>;

  return {
    adUnitId: readString(source.adUnitId ?? source.videoAdUnitId),
    rewardDiamonds: readNumber(source.rewardDiamonds ?? source.diamonds),
    dailyLimit: readNumber(source.dailyLimit ?? source.dailyMax),
    todayClaimed: readNumber(source.todayClaimed ?? source.todayCount),
    isEnabled: readBoolean(source.isEnabled ?? source.enabled, true),
    rules: readStringArray(source.rules ?? source.rewardRules)
  };
}

export function normalizeInviteInfo(input: InviteInfo): InviteInfo {
  const source = normalizeApiValue(input) as InviteInfo & Record<string, unknown>;
  const rules = readStringArray(source.rules ?? source.rewardRules);

  return {
    inviteCode: readString(source.inviteCode ?? source.code ?? source.invitationCode),
    inviteCount: readNumber(source.inviteCount ?? source.invitedCount),
    rewardDiamonds: readNumber(source.rewardDiamonds ?? source.diamonds),
    rules
  };
}
