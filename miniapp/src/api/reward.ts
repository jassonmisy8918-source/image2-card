import type { AdRewardProfile, InviteInfo } from '@/types';

import { request } from './http';
import { normalizeAdRewardProfile, normalizeInviteInfo, normalizeObjectResponse } from './normalize';

export async function fetchAdRewardProfile(): Promise<AdRewardProfile> {
  const result = await request<AdRewardProfile | { profile?: AdRewardProfile; adRewardProfile?: AdRewardProfile }>({
    url: '/api/ad-rewards/profile'
  });
  return normalizeAdRewardProfile(normalizeObjectResponse<AdRewardProfile>(result, ['profile', 'adRewardProfile', 'ad_reward_profile']));
}

export function claimAdReward(payload: { rewardToken: string; adUnitId: string }): Promise<Record<string, unknown>> {
  return request({
    url: '/api/ad-rewards/claim',
    method: 'POST',
    data: {
      reward_token: payload.rewardToken,
      ad_unit_id: payload.adUnitId
    }
  });
}

export async function fetchInviteInfo(): Promise<InviteInfo> {
  const result = await request<InviteInfo | { invite?: InviteInfo; inviteInfo?: InviteInfo; profile?: InviteInfo }>({
    url: '/api/invite/info'
  });
  return normalizeInviteInfo(normalizeObjectResponse<InviteInfo>(result, ['invite', 'inviteInfo', 'invite_info', 'profile']));
}
