import type { RechargeOrderResult, RechargePackage, WechatPaymentParams } from '@/types';

import { request } from './http';
import { normalizeListResponse, normalizeRechargeOrderResult, normalizeRechargePackage, normalizeWechatPaymentParams } from './normalize';

type RawRechargeOrderResult = RechargeOrderResult & {
  payParams?: WechatPaymentParams;
  payment_params?: WechatPaymentParams;
  pay_params?: WechatPaymentParams;
  payment?: WechatPaymentParams;
};

export async function fetchRechargePackages(): Promise<{ items: RechargePackage[] }> {
  const result = await request<{ items?: RechargePackage[]; data?: RechargePackage[] } | RechargePackage[]>({
    url: '/api/recharge/packages'
  });

  return normalizeListResponse(result, normalizeRechargePackage);
}

export async function createRechargeOrder(packageId: string | number): Promise<RechargeOrderResult> {
  const result = await request<RawRechargeOrderResult>({
    url: '/api/recharge/orders',
    method: 'POST',
    data: { package_id: packageId }
  });

  return normalizeRechargeOrderResult(result);
}

export function extractPaymentParams(result: RechargeOrderResult): WechatPaymentParams | null {
  return normalizeWechatPaymentParams(result.paymentParams);
}

export function requestWechatPayment(params: WechatPaymentParams): Promise<void> {
  return new Promise((resolve, reject) => {
    uni.requestPayment({
      provider: 'wxpay',
      timeStamp: params.timeStamp,
      nonceStr: params.nonceStr,
      package: params.package,
      signType: params.signType,
      paySign: params.paySign,
      success: () => resolve(),
      fail: reject
    });
  });
}
