import { defineStore } from 'pinia';

import { fetchBalance } from '@/api';
import type { BalanceOverview, UserProfile } from '@/types';

interface UserState {
  profile: UserProfile | null;
  balance: BalanceOverview | null;
}

export const useUserStore = defineStore('user', {
  state: (): UserState => ({
    profile: null,
    balance: null
  }),
  actions: {
    async refreshBalance() {
      this.balance = await fetchBalance();
      return this.balance;
    }
  }
});

