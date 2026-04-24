import { request } from './http';

export function createRechargeOrder(packageId: string): Promise<Record<string, unknown>> {
  return request({
    url: '/api/recharge/orders',
    method: 'POST',
    data: { package_id: packageId }
  });
}

