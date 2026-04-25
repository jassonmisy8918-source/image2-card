import type { ApiEnvelope } from '@/types/api';
import type { RewardRule, RewardRulePayload, RewardRuleType } from '@/types/reward';

import { http } from './http';

export async function fetchRewardRules(): Promise<RewardRule[]> {
  const response = await http.get<ApiEnvelope<{ items: RewardRule[] }>>('/reward-rules');
  return response.data.data.items;
}

export async function fetchRewardRule(type: RewardRuleType): Promise<RewardRule> {
  const response = await http.get<ApiEnvelope<{ rule: RewardRule }>>(`/reward-rules/${type}`);
  return response.data.data.rule;
}

export async function saveRewardRule(type: RewardRuleType, payload: RewardRulePayload): Promise<RewardRule> {
  const response = await http.put<ApiEnvelope<{ rule: RewardRule }>>(`/reward-rules/${type}`, payload);
  return response.data.data.rule;
}
