import { defineStore } from 'pinia';

import { fetchBalance } from '@/api';
import { normalizeUserProfile } from '@/api/normalize';
import { ENABLE_DEMO_FALLBACK } from '@/config/app';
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
      try {
        this.balance = await fetchBalance();
      } catch (error) {
        if (!ENABLE_DEMO_FALLBACK) {
          throw error;
        }

        this.balance ??= { diamonds: this.profile?.diamondBalance ?? 1280 };
      }
      return this.balance;
    }
  }
});

