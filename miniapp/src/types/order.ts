export interface OrderRecord {
  id: string;
  title?: string;
  packageName?: string;
  package_name?: string;
  amount: number;
  status: 'paid' | 'pending' | 'closed';
  createdAt?: string;
  created_at?: string;
}

export interface RechargeRecord {
  id: string;
  packageName?: string;
  package_name?: string;
  title?: string;
  diamonds: number;
  amount: number;
  createdAt?: string;
  created_at?: string;
}

export interface RewardRecord {
  id: string;
  title: string;
  rewardDiamonds: number;
  reward_diamonds?: number;
  createdAt?: string;
  created_at?: string;
  status: 'granted' | 'pending';
}
