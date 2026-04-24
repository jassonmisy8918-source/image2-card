import type { JsonValue } from './api';

export const rewardRuleTypes = [
  'registration',
  'invite',
  'ad',
  'first_generation',
  'first_recharge'
] as const;

export type RewardRuleType = (typeof rewardRuleTypes)[number];

export interface RewardRule {
  id: number;
  type: RewardRuleType;
  is_enabled: boolean;
  diamonds: number;
  trigger_conditions?: JsonValue | null;
  claim_limits?: JsonValue | null;
  created_at?: string;
  updated_at?: string;
}

export interface RewardRulePayload {
  is_enabled: boolean;
  diamonds: number;
  trigger_conditions?: JsonValue;
  claim_limits?: JsonValue;
}
