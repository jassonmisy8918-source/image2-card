import type { BalanceOverview, DiamondLedgerItem, OrderRecord, RechargeRecord, RewardRecord } from '@/types';

import { request } from './http';

export function fetchBalance(): Promise<BalanceOverview> {
  return request({ url: '/api/me/balance' });
}

export function fetchDiamondLedgers(): Promise<{ data?: DiamondLedgerItem[]; items?: DiamondLedgerItem[] }> {
  return request({ url: '/api/me/diamond-ledgers' });
}

export function fetchOrders(): Promise<{ items: OrderRecord[] }> {
  return request({ url: '/api/me/orders' });
}

export function fetchRechargeRecords(): Promise<{ items: RechargeRecord[] }> {
  return request({ url: '/api/me/recharge-records' });
}

export function fetchAdRewardRecords(): Promise<{ items: RewardRecord[] }> {
  return request({ url: '/api/me/ad-reward-records' });
}

export function fetchInviteRewardRecords(): Promise<{ items: RewardRecord[] }> {
  return request({ url: '/api/me/invite-reward-records' });
}

