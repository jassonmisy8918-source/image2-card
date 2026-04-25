import { defineStore } from 'pinia';

import { fetchBalance } from '@/api';
import { normalizeUserProfile } from '@/api/normalize';
import type { BalanceOverview, UserProfile } from '@/types';

import { useAuthStore } from './auth';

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
    hydrateProfileFromSession() {
      const auth = useAuthStore();
      this.profile = normalizeUserProfile(auth.session?.user);
      if (!this.balance && this.profile?.diamondBalance != null) {
        this.balance = { diamonds: this.profile.diamondBalance };
      }
    },
    async refreshBalance() {
      this.hydrateProfileFromSession();
      this.balance = await fetchBalance();
      return this.balance;
    }
  }
});

