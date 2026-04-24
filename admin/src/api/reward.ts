import type { ApiEnvelope } from '@/types/api';
import type { RewardRule, RewardRulePayload, RewardRuleType } from '@/types/reward';

import { http } from './http';

export async function saveRewardRule(type: RewardRuleType, payload: RewardRulePayload): Promise<RewardRule> {
  const response = await http.put<ApiEnvelope<{ rule: RewardRule }>>(`/reward-rules/${type}`, payload);
  return response.data.data.rule;
}
