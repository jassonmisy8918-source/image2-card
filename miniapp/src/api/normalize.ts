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
      ? Array.isArray(nested.items)
        ? (nested.items as T[])
        : Array.isArray(nested.data)
          ? (nested.data as T[])
          : []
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

function collectImageUrls(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item === 'string') {
        return item;
      }

      if (isPlainObject(item)) {
        return readString(item.url ?? item.imageUrl ?? item.image_url);
      }

      return '';
    })
    .filter((url, index, all): url is string => url.length > 0 && all.indexOf(url) === index);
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
  const source = normalizeApiValue(input) as ImageCategory;

  return {
    id: String(source.id),
    name: readString(source.name, '分类'),
    summary: source.summary,
    icon: source.icon,
    typeCount: readNumber(source.typeCount),
    children: Array.isArray(source.children) ? source.children.map(normalizeImageCategory) : []
  };
}

export function normalizeImageType(input: ImageType): ImageType {
  const source = normalizeApiValue(input) as ImageType;

  return {
    id: String(source.id),
    categoryId: source.categoryId != null ? String(source.categoryId) : undefined,
    name: readString(source.name, '图片模板'),
    summary: source.summary,
    description: source.description,
    priceDiamonds: readNumber(source.priceDiamonds),
    processingMinutes: readNumber(source.processingMinutes),
    tags: readStringArray(source.tags),
    samplePrompts: readStringArray(source.samplePrompts)
  };
}

export function normalizeGenerationTask(input: GenerationTask): GenerationTask {
  const source = normalizeObjectResponse<GenerationTask>(input, ['task', 'generation']);
  const resultImages = [
    ...collectImageUrls(source.resultImages),
    ...collectImageUrls(source.generatedImages),
    ...collectImageUrls(source.storedImages)
  ].filter((url, index, all) => all.indexOf(url) === index);

  return {
    id: String(source.id ?? ''),
    imageTypeId: source.imageTypeId != null ? String(source.imageTypeId) : undefined,
    imageTypeName: source.imageTypeName,
    status: source.status || 'pending',
    progress: readNumber(source.progress),
    generateCount: readNumber(source.generateCount ?? source.count, resultImages.length),
    count: readNumber(source.count ?? source.generateCount, resultImages.length),
    costDiamonds: readNumber(source.costDiamonds ?? source.diamonds),
    diamonds: readNumber(source.diamonds ?? source.costDiamonds),
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
    completedAt: source.completedAt,
    prompt: source.prompt,
    inputImageUrl: source.inputImageUrl,
    resultImages,
    generatedImages: collectImageUrls(source.generatedImages),
    storedImages: collectImageUrls(source.storedImages),
    failureReason: source.failureReason
  };
}

export function normalizeRechargePackage(input: RechargePackage): RechargePackage {
  const source = normalizeApiValue(input) as RechargePackage;

  return {
    id: source.id,
    name: readString(source.name, '充值套餐'),
    diamonds: readNumber(source.diamonds),
    bonusDiamonds: readNumber(source.bonusDiamonds),
    amountCents: readNumber(source.amountCents),
    description: source.description ?? null,
    isEnabled: readBoolean(source.isEnabled, true)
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
  const source = normalizeApiValue(input) as OrderRecord;

  return {
    id: source.id,
    orderNo: readString(source.orderNo, String(source.id ?? '')),
    title: source.title,
    packageName: source.packageName ?? source.title,
    amount: source.amount != null ? readNumber(source.amount) : undefined,
    amountCents: source.amountCents != null ? readNumber(source.amountCents) : undefined,
    diamonds: readNumber(source.diamonds),
    status: readString(source.status, 'pending'),
    createdAt: source.createdAt
  };
}

export function normalizeRechargeRecord(input: RechargeRecord): RechargeRecord {
  const source = normalizeApiValue(input) as RechargeRecord;

  return {
    id: source.id,
    packageName: source.packageName ?? source.title ?? '充值到账',
    title: source.title,
    diamonds: readNumber(source.diamonds),
    amount: source.amount != null ? readNumber(source.amount) : undefined,
    amountCents: source.amountCents != null ? readNumber(source.amountCents) : undefined,
    createdAt: source.createdAt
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
  const source = normalizeApiValue(input) as DiamondLedgerItem;

  return {
    id: String(source.id),
    title: source.title,
    change: readNumber(source.change ?? source.amount),
    amount: readNumber(source.amount ?? source.change),
    balanceAfter: source.balanceAfter != null ? readNumber(source.balanceAfter) : undefined,
    createdAt: source.createdAt,
    source: source.source
  };
}

export function normalizeAdRewardProfile(input: AdRewardProfile): AdRewardProfile {
  const source = normalizeApiValue(input) as AdRewardProfile;

  return {
    adUnitId: readString(source.adUnitId),
    rewardDiamonds: readNumber(source.rewardDiamonds),
    dailyLimit: readNumber(source.dailyLimit),
    todayClaimed: readNumber(source.todayClaimed),
    isEnabled: readBoolean(source.isEnabled, true),
    rules: readStringArray(source.rules)
  };
}

export function normalizeInviteInfo(input: InviteInfo): InviteInfo {
  const source = normalizeApiValue(input) as InviteInfo;
  const rules = Array.isArray(source.rules) ? source.rules.filter((rule): rule is string => typeof rule === 'string') : [];

  return {
    inviteCode: readString(source.inviteCode),
    inviteCount: readNumber(source.inviteCount),
    rewardDiamonds: readNumber(source.rewardDiamonds),
    rules
  };
}
