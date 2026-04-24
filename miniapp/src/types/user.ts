export interface UserProfile {
  id: string | number;
  nickname?: string | null;
  avatarUrl?: string;
  avatar_url?: string;
  mobile?: string;
  inviterCode?: string;
  inviter_code?: string;
  inviteCode?: string;
  invite_code?: string;
  inviteCount?: number;
  invite_count?: number;
  diamondBalance?: number;
  diamond_balance?: number;
  status?: string;
}

export interface BalanceOverview {
  diamonds: number;
  cashBalance?: number;
  couponCount?: number;
  cash_balance?: number;
  coupon_count?: number;
}

export interface DiamondLedgerItem {
  id: string;
  title?: string;
  change?: number;
  amount?: number;
  balanceAfter?: number;
  balance_after?: number;
  createdAt?: string;
  created_at?: string;
  source?: 'generation' | 'recharge' | 'reward' | 'refund';
}
