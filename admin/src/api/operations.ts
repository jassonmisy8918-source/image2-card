import type { ApiEnvelope, JsonValue, PaginatedData } from '@/types/api';
import type {
  AdminAiCallLog,
  AdminDiamondLedger,
  AdminGenerationTask,
  AdminListQuery,
  AdminOperationLog,
  AdminOrder,
  AdminRewardRecord,
  AdminUser,
  DiamondAdjustmentPayload,
  RechargePackage,
  RechargePackagePayload
} from '@/types/operations';

import { http } from './http';

type RawRecord = Record<string, unknown>;
type QueryParams = Record<string, string | number>;

interface ItemsEnvelope<T> {
  items?: T[];
  data?: T[];
  total?: number;
  current_page?: number;
  per_page?: number;
}

function normalizeParamValue(value: unknown): string | number | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }

  return undefined;
}

function cleanParams(params?: AdminListQuery): QueryParams {
  return Object.fromEntries(
    Object.entries(params ?? {})
      .map(([key, value]) => [key, normalizeParamValue(value)] as const)
      .filter(([, value]) => value !== undefined)
  ) as QueryParams;
}

function asRecord(value: unknown): RawRecord {
  return value && typeof value === 'object' ? (value as RawRecord) : {};
}

function pick<T>(record: RawRecord, ...keys: string[]): T | undefined {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined) {
      return value as T;
    }
  }

  return undefined;
}

function normalizeBool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    return ['1', 'true', 'enabled', 'active'].includes(value.toLowerCase());
  }

  return fallback;
}

function normalizeRechargePackage(item: RechargePackage): RechargePackage {
  const record = asRecord(item);
  const diamonds = Number(pick(record, 'diamonds') ?? 0);
  const bonusDiamonds = pick<number | null>(record, 'bonus_diamonds', 'bonusDiamonds') ?? 0;

  return {
    ...item,
    bonus_diamonds: bonusDiamonds,
    total_diamonds: pick<number | null>(record, 'total_diamonds', 'totalDiamonds') ?? diamonds + Number(bonusDiamonds ?? 0),
    price_cents: Number(pick(record, 'price_cents', 'priceCents') ?? 0),
    badge_text: pick<string | null>(record, 'badge_text', 'badgeText'),
    sort_order: Number(pick(record, 'sort_order', 'sortOrder') ?? 0),
    is_enabled: normalizeBool(pick(record, 'is_enabled', 'isEnabled'), true)
  };
}

function normalizeOrder(item: AdminOrder): AdminOrder {
  const record = asRecord(item);
  const prepayPayload = pick<JsonValue | null>(record, 'prepay_payload', 'prepayPayload');
  const prepayRecord = asRecord(prepayPayload);

  return {
    ...item,
    order_no: pick<string>(record, 'order_no', 'orderNo'),
    package_id: pick<number | string | null>(record, 'package_id', 'packageId'),
    package_name: pick<string | null>(record, 'package_name', 'packageName'),
    amount_cents: Number(pick(record, 'amount_cents', 'amountCents') ?? 0),
    payment_channel: pick<string | null>(record, 'payment_channel', 'paymentChannel'),
    prepay_id: pick<string | null>(record, 'prepay_id', 'prepayId') ?? pick<string | null>(prepayRecord, 'prepay_id'),
    transaction_id: pick<string | null>(record, 'transaction_id', 'transactionId'),
    prepay_payload: prepayPayload,
    query_payload: pick<JsonValue | null>(record, 'query_payload', 'queryPayload'),
    close_payload: pick<JsonValue | null>(record, 'close_payload', 'closePayload'),
    refund_no: pick<string | null>(record, 'refund_no', 'refundNo'),
    wechat_refund_id: pick<string | null>(record, 'wechat_refund_id', 'wechatRefundId'),
    refund_status: pick<string | null>(record, 'refund_status', 'refundStatus'),
    refund_reason: pick<string | null>(record, 'refund_reason', 'refundReason'),
    refund_payload: pick<JsonValue | null>(record, 'refund_payload', 'refundPayload'),
    refund_notify_payload: pick<JsonValue | null>(record, 'refund_notify_payload', 'refundNotifyPayload'),
    refund_notify_status: pick<string | null>(record, 'refund_notify_status', 'refundNotifyStatus'),
    notify_failure_payload: pick<JsonValue | null>(record, 'notify_failure_payload', 'notifyFailurePayload'),
    refund_failure_payload: pick<JsonValue | null>(record, 'refund_failure_payload', 'refundFailurePayload'),
    paid_at: pick<string | null>(record, 'paid_at', 'paidAt'),
    closed_at: pick<string | null>(record, 'closed_at', 'closedAt'),
    refund_requested_at: pick<string | null>(record, 'refund_requested_at', 'refundRequestedAt'),
    refunded_at: pick<string | null>(record, 'refunded_at', 'refundedAt'),
    notify_payload: pick<JsonValue | null>(record, 'notify_payload', 'notifyPayload')
  };
}

function normalizeRewardRecord(item: AdminRewardRecord): AdminRewardRecord {
  const record = asRecord(item);

  return {
    ...item,
    type: pick<string>(record, 'type', 'reward_type', 'rewardType') ?? item.type,
    source_type: pick<string | null>(record, 'source_type', 'sourceType'),
    source_id: pick<number | string | null>(record, 'source_id', 'sourceId'),
    failure_reason: pick<string | null>(record, 'failure_reason', 'failureReason'),
    granted_at: pick<string | null>(record, 'granted_at', 'grantedAt', 'claimed_at', 'claimedAt')
  };
}

function normalizeGenerationTask(item: AdminGenerationTask): AdminGenerationTask {
  const record = asRecord(item);

  return {
    ...item,
    image_type_id: pick<number | string | null>(record, 'image_type_id', 'imageTypeId'),
    image_type_name: pick<string | null>(record, 'image_type_name', 'imageTypeName'),
    diamonds_cost: pick<number>(record, 'diamonds_cost', 'diamondsCost', 'cost_diamonds', 'costDiamonds'),
    prompt: pick<string | null>(record, 'prompt', 'prompt_snapshot', 'promptSnapshot'),
    failure_reason: pick<string | null>(record, 'failure_reason', 'failureReason'),
    input_image_url: pick<string | null>(record, 'input_image_url', 'inputImageUrl'),
    result_images: pick<string[] | null>(record, 'result_images', 'resultImages'),
    input_payload: pick<JsonValue | null>(record, 'input_payload', 'inputPayload', 'request_payload', 'requestPayload'),
    response_payload: pick<JsonValue | null>(record, 'response_payload', 'responsePayload'),
    refunded_at: pick<string | null>(record, 'refunded_at', 'refundedAt'),
    completed_at: pick<string | null>(record, 'completed_at', 'completedAt', 'finished_at', 'finishedAt')
  };
}

function normalizeUser(item: AdminUser): AdminUser {
  const record = asRecord(item);

  return {
    ...item,
    avatar_url: pick<string | null>(record, 'avatar_url', 'avatarUrl'),
    diamond_balance: Number(pick(record, 'diamond_balance', 'diamondBalance') ?? 0),
    total_recharged_diamonds: pick<number | null>(record, 'total_recharged_diamonds', 'totalRechargedDiamonds'),
    total_consumed_diamonds: pick<number | null>(record, 'total_consumed_diamonds', 'totalConsumedDiamonds'),
    invite_code: pick<string | null>(record, 'invite_code', 'inviteCode'),
    inviter_id: pick<number | string | null>(record, 'inviter_id', 'inviterId'),
    invited_count: pick<number | null>(record, 'invited_count', 'invitedCount'),
    last_login_at: pick<string | null>(record, 'last_login_at', 'lastLoginAt')
  };
}

function normalizeDiamondLedger(item: AdminDiamondLedger): AdminDiamondLedger {
  const record = asRecord(item);

  return {
    ...item,
    balance_before: pick<number>(record, 'balance_before', 'balanceBefore'),
    balance_after: pick<number>(record, 'balance_after', 'balanceAfter'),
    source_type: pick<string | null>(record, 'source_type', 'sourceType'),
    source_id: pick<number | string | null>(record, 'source_id', 'sourceId'),
    operator_id: pick<number | string | null>(record, 'operator_id', 'operatorId')
  };
}

function normalizeAiCallLog(item: AdminAiCallLog): AdminAiCallLog {
  const record = asRecord(item);

  return {
    ...item,
    generation_task_id: pick<number | string | null>(record, 'generation_task_id', 'generationTaskId'),
    ai_provider_config_id: pick<number | string | null>(record, 'ai_provider_config_id', 'aiProviderConfigId'),
    request_id: pick<string | null>(record, 'request_id', 'requestId'),
    provider_name: pick<string | null>(record, 'provider_name', 'providerName'),
    model: pick<string | null>(record, 'model'),
    endpoint_path: pick<string | null>(record, 'endpoint_path', 'endpointPath'),
    latency_ms: pick<number | null>(record, 'latency_ms', 'latencyMs'),
    http_status: pick<number | null>(record, 'http_status', 'httpStatus'),
    request_payload: pick<JsonValue | null>(record, 'request_payload', 'requestPayload'),
    response_payload: pick<JsonValue | null>(record, 'response_payload', 'responsePayload'),
    error_message: pick<string | null>(record, 'error_message', 'errorMessage')
  };
}

function normalizeAdminOperationLog(item: AdminOperationLog): AdminOperationLog {
  const record = asRecord(item);

  return {
    ...item,
    admin_user_id: pick<number | string | null>(record, 'admin_user_id', 'adminUserId'),
    target_type: pick<string | null>(record, 'target_type', 'targetType'),
    target_id: pick<number | string | null>(record, 'target_id', 'targetId'),
    payload: pick<JsonValue | null>(record, 'payload'),
    ip: pick<string | null>(record, 'ip')
  };
}

function normalizePage<T>(payload: PaginatedData<T> | ItemsEnvelope<T>, normalizeItem?: (item: T) => T): PaginatedData<T> {
  if (Array.isArray((payload as PaginatedData<T>).data) && 'links' in payload) {
    const page = payload as PaginatedData<T>;
    return {
      ...page,
      data: normalizeItem ? page.data.map(normalizeItem) : page.data
    };
  }

  const items = (payload as ItemsEnvelope<T>).items ?? (payload as ItemsEnvelope<T>).data ?? [];
  const data = normalizeItem ? items.map(normalizeItem) : items;

  return {
    current_page: Number(payload.current_page ?? 1),
    data,
    first_page_url: '',
    from: items.length ? 1 : null,
    last_page: 1,
    last_page_url: '',
    links: [],
    next_page_url: null,
    path: '',
    per_page: Number(payload.per_page ?? data.length),
    prev_page_url: null,
    to: data.length || null,
    total: Number(payload.total ?? data.length)
  };
}

async function fetchPage<T>(
  url: string,
  params?: AdminListQuery,
  normalizeItem?: (item: T) => T
): Promise<PaginatedData<T>> {
  const response = await http.get<ApiEnvelope<PaginatedData<T> | ItemsEnvelope<T>>>(url, {
    params: cleanParams(params)
  });

  return normalizePage(response.data.data, normalizeItem);
}

async function exportPage(url: string, params?: AdminListQuery): Promise<Blob> {
  const response = await http.get<Blob>(url, {
    params: cleanParams(params),
    responseType: 'blob'
  });

  return response.data;
}

export function fetchRechargePackages(params?: AdminListQuery): Promise<PaginatedData<RechargePackage>> {
  return fetchPage<RechargePackage>('/recharge-packages', params, normalizeRechargePackage);
}

export function exportRechargePackages(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/recharge-packages/export', params);
}

export async function fetchRechargePackage(packageId: number | string): Promise<RechargePackage> {
  const response = await http.get<ApiEnvelope<{ package: RechargePackage }>>(`/recharge-packages/${packageId}`);
  return normalizeRechargePackage(response.data.data.package);
}

export async function saveRechargePackage(
  payload: RechargePackagePayload,
  packageId?: number | string
): Promise<RechargePackage> {
  const response = packageId
    ? await http.put<ApiEnvelope<{ package: RechargePackage }>>(`/recharge-packages/${packageId}`, payload)
    : await http.post<ApiEnvelope<{ package: RechargePackage }>>('/recharge-packages', payload);

  return normalizeRechargePackage(response.data.data.package);
}

export function fetchOrders(params?: AdminListQuery): Promise<PaginatedData<AdminOrder>> {
  return fetchPage<AdminOrder>('/orders', params, normalizeOrder);
}

export function exportOrders(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/orders/export', params);
}

export async function fetchOrder(orderId: number | string): Promise<AdminOrder> {
  const response = await http.get<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${orderId}`);
  return normalizeOrder(response.data.data.order);
}

export async function refundOrder(orderId: number | string, reason?: string): Promise<AdminOrder> {
  const response = await http.post<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${orderId}/refund`, { reason });
  return normalizeOrder(response.data.data.order);
}

export async function syncOrder(orderId: number | string): Promise<AdminOrder> {
  const response = await http.post<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${orderId}/sync`);
  return normalizeOrder(response.data.data.order);
}

export async function closeOrder(orderId: number | string, reason?: string): Promise<AdminOrder> {
  const response = await http.post<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${orderId}/close`, { reason });
  return normalizeOrder(response.data.data.order);
}

export async function queryOrderRefund(orderId: number | string): Promise<AdminOrder> {
  const response = await http.post<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${orderId}/refund/query`);
  return normalizeOrder(response.data.data.order);
}

export function fetchGenerationTasks(params?: AdminListQuery): Promise<PaginatedData<AdminGenerationTask>> {
  return fetchPage<AdminGenerationTask>('/generation-tasks', params, normalizeGenerationTask);
}

export function exportGenerationTasks(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/generation-tasks/export', params);
}

export async function fetchGenerationTask(taskId: number | string): Promise<AdminGenerationTask> {
  const response = await http.get<ApiEnvelope<{ task: AdminGenerationTask }>>(`/generation-tasks/${taskId}`);
  return normalizeGenerationTask(response.data.data.task);
}

export async function retryGenerationTask(taskId: number | string): Promise<AdminGenerationTask> {
  const response = await http.post<ApiEnvelope<{ task: AdminGenerationTask }>>(`/generation-tasks/${taskId}/retry`);
  return normalizeGenerationTask(response.data.data.task);
}

export async function refundGenerationTask(taskId: number | string, reason?: string): Promise<AdminGenerationTask> {
  const response = await http.post<ApiEnvelope<{ task: AdminGenerationTask }>>(`/generation-tasks/${taskId}/refund`, {
    reason
  });
  return normalizeGenerationTask(response.data.data.task);
}

export function fetchUsers(params?: AdminListQuery): Promise<PaginatedData<AdminUser>> {
  return fetchPage<AdminUser>('/users', params, normalizeUser);
}

export function exportUsers(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/users/export', params);
}

export async function fetchUser(userId: number | string): Promise<AdminUser> {
  const response = await http.get<ApiEnvelope<{ user: AdminUser }>>(`/users/${userId}`);
  return normalizeUser(response.data.data.user);
}

export async function adjustUserDiamonds(
  userId: number | string,
  payload: DiamondAdjustmentPayload
): Promise<AdminUser> {
  const response = await http.post<ApiEnvelope<{ user: AdminUser }>>(`/users/${userId}/diamonds/adjust`, payload);
  return normalizeUser(response.data.data.user);
}

export function fetchDiamondLedgers(params?: AdminListQuery): Promise<PaginatedData<AdminDiamondLedger>> {
  return fetchPage<AdminDiamondLedger>('/diamond-ledgers', params, normalizeDiamondLedger);
}

export function exportDiamondLedgers(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/diamond-ledgers/export', params);
}

export function fetchRewardRecords(params?: AdminListQuery): Promise<PaginatedData<AdminRewardRecord>> {
  return fetchPage<AdminRewardRecord>('/reward-records', params, normalizeRewardRecord);
}

export function exportRewardRecords(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/reward-records/export', params);
}

export function fetchAiCallLogs(params?: AdminListQuery): Promise<PaginatedData<AdminAiCallLog>> {
  return fetchPage<AdminAiCallLog>('/ai-call-logs', params, normalizeAiCallLog);
}

export function exportAiCallLogs(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/ai-call-logs/export', params);
}

export async function fetchAiCallLog(logId: number | string): Promise<AdminAiCallLog> {
  const response = await http.get<ApiEnvelope<{ log: AdminAiCallLog }>>(`/ai-call-logs/${logId}`);
  return normalizeAiCallLog(response.data.data.log);
}

export function fetchAdminOperationLogs(params?: AdminListQuery): Promise<PaginatedData<AdminOperationLog>> {
  return fetchPage<AdminOperationLog>('/admin-operation-logs', params, normalizeAdminOperationLog);
}

export function exportAdminOperationLogs(params?: AdminListQuery): Promise<Blob> {
  return exportPage('/admin-operation-logs/export', params);
}
