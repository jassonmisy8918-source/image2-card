import type { BalanceOverview, DiamondLedgerItem, OrderRecord, RechargeRecord, RewardRecord } from '@/types';

import { request } from './http';
import {
  normalizeBalanceOverview,
  normalizeDiamondLedgerItem,
  normalizeListResponse,
  normalizeObjectResponse,
  normalizeOrderRecord,
  normalizeRechargeRecord,
  normalizeRewardRecord
} from './normalize';

export async function fetchBalance(): Promise<BalanceOverview> {
  const result = await request<BalanceOverview>({ url: '/api/me/balance' });
  return normalizeBalanceOverview(result);
}

export async function fetchDiamondLedgers(): Promise<{ items: DiamondLedgerItem[] }> {
  const result = await request<{ data?: DiamondLedgerItem[]; items?: DiamondLedgerItem[] } | DiamondLedgerItem[]>({
    url: '/api/me/diamond-ledgers'
  });

  return normalizeListResponse(result, normalizeDiamondLedgerItem);
}

export async function fetchOrders(): Promise<{ items: OrderRecord[] }> {
  const result = await request<{ items?: OrderRecord[]; data?: OrderRecord[] } | OrderRecord[]>({ url: '/api/me/orders' });
  return normalizeListResponse(result, normalizeOrderRecord);
}

export async function fetchOrder(orderId: string | number): Promise<{ order: OrderRecord }> {
  const result = await request<OrderRecord | { order?: OrderRecord }>({
    url: `/api/recharge/orders/${encodeURIComponent(String(orderId))}`
  });

  return { order: normalizeOrderRecord(normalizeObjectResponse<OrderRecord>(result, ['order'])) };
}

export async function syncRechargeOrder(orderId: string | number): Promise<{ order: OrderRecord }> {
  const result = await request<OrderRecord | { order?: OrderRecord }>({
    url: `/api/recharge/orders/${encodeURIComponent(String(orderId))}/sync`,
    method: 'POST'
  });

  return { order: normalizeOrderRecord(normalizeObjectResponse<OrderRecord>(result, ['order'])) };
}

export async function fetchRechargeRecords(): Promise<{ items: RechargeRecord[] }> {
  const result = await request<{ items?: RechargeRecord[]; data?: RechargeRecord[] } | RechargeRecord[]>({
    url: '/api/me/recharge-records'
  });

  return normalizeListResponse(result, normalizeRechargeRecord);
}

export async function fetchAdRewardRecords(): Promise<{ items: RewardRecord[] }> {
  const result = await request<{ items?: RewardRecord[]; data?: RewardRecord[] } | RewardRecord[]>({
    url: '/api/me/ad-reward-records'
  });

  return normalizeListResponse(result, normalizeRewardRecord);
}

export async function fetchInviteRewardRecords(): Promise<{ items: RewardRecord[] }> {
  const result = await request<{ items?: RewardRecord[]; data?: RewardRecord[] } | RewardRecord[]>({
    url: '/api/me/invite-reward-records'
  });

  return normalizeListResponse(result, normalizeRewardRecord);
}

