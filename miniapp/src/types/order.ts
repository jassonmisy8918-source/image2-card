export interface RechargePackage {
  id: string | number;
  name: string;
  diamonds: number;
  bonusDiamonds?: number;
  amountCents?: number;
  description?: string | null;
  isEnabled?: boolean;
}

export interface WechatPaymentParams {
  timeStamp: string;
  nonceStr: string;
  package: string;
  signType: string;
  paySign: string;
}

export interface RechargeOrderResult {
  order?: OrderRecord;
  paymentParams?: WechatPaymentParams;
}

export interface OrderRecord {
  id: string | number;
  orderNo?: string;
  title?: string;
  packageName?: string;
  amount?: number;
  amountCents?: number;
  diamonds: number;
  status: 'paid' | 'pending' | 'closed' | 'refunded' | string;
  prepayId?: string | null;
  transactionId?: string | null;
  refundStatus?: string | null;
  refundReason?: string | null;
  paidAt?: string | null;
  closedAt?: string | null;
  refundRequestedAt?: string | null;
  refundedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface RechargeRecord {
  id: string | number;
  orderNo?: string;
  packageName?: string;
  title?: string;
  diamonds: number;
  amount?: number;
  amountCents?: number;
  status?: 'paid' | 'pending' | 'closed' | 'refunded' | string;
  paidAt?: string | null;
  closedAt?: string | null;
  refundedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface RewardRecord {
  id: string | number;
  title: string;
  type?: string;
  rewardDiamonds?: number;
  diamonds?: number;
  createdAt?: string;
  status: 'granted' | 'pending' | 'failed' | string;
}

export interface InviteInfo {
  inviteCode?: string;
  inviteCount?: number;
  rewardDiamonds?: number;
  rules?: string[];
}

export interface AdRewardProfile {
  adUnitId?: string;
  rewardDiamonds?: number;
  dailyLimit?: number;
  todayClaimed?: number;
  isEnabled?: boolean;
  rules?: string[];
}
