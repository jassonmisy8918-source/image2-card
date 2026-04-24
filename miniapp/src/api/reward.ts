import { request } from './http';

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

export function fetchInviteInfo(): Promise<Record<string, unknown>> {
  return request({ url: '/api/invite/info' });
}

