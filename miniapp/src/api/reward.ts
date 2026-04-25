import type { AdRewardProfile, InviteInfo } from '@/types';

import { request } from './http';
import { normalizeAdRewardProfile, normalizeInviteInfo } from './normalize';

export async function fetchAdRewardProfile(): Promise<AdRewardProfile> {
  const result = await request<AdRewardProfile>({ url: '/api/ad-rewards/profile' });
  return normalizeAdRewardProfile(result);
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
  const result = await request<InviteInfo>({ url: '/api/invite/info' });
  return normalizeInviteInfo(result);
}
