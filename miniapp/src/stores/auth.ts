import { defineStore } from 'pinia';

import { wechatLogin } from '@/api';
import { AUTH_SESSION_KEY } from '@/constants/storage';
import type { AuthSession } from '@/types';
import { normalizeAuthSession, readSessionToken } from '@/api/normalize';

interface AuthState {
  session: AuthSession | null;
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    session: normalizeAuthSession((uni.getStorageSync(AUTH_SESSION_KEY) as AuthSession | '') || null)
  }),
  getters: {
    isLoggedIn: (state) => Boolean(readSessionToken(state.session))
  },
  actions: {
    async login(inviterCode?: string) {
      const loginResult = await uni.login({ provider: 'weixin' });
      const session = normalizeAuthSession(await wechatLogin({ code: loginResult.code, inviterCode }));
      this.session = session;
      if (session) {
        uni.setStorageSync(AUTH_SESSION_KEY, session);
      }
      return session;
    },
    logout() {
      this.session = null;
      uni.removeStorageSync(AUTH_SESSION_KEY);
    }
  }
});
