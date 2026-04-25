<template>
  <view class="page profile-page">
    <view class="user-header">
      <view class="avatar">{{ avatarText }}</view>
      <view class="stack">
        <text class="title-sm">{{ user.profile?.nickname || '小画家' }}</text>
        <text class="meta-text">ID: {{ user.profile?.id ?? '-' }}</text>
      </view>
    </view>

    <view class="diamond-card" @tap="go('/pages/wallet/balance/index')">
      <text class="diamond-label">{{ profileText.balance_title }}</text>
      <view class="row-between">
        <text class="diamond-value">💎 {{ user.balance?.diamonds ?? 0 }}</text>
        <button class="recharge-button">{{ profileText.recharge_button_text }}</button>
      </view>
      <text v-if="balanceLoading" class="diamond-note">余额加载中...</text>
      <text v-else-if="balanceError" class="diamond-note">{{ balanceError }}</text>
    </view>

    <view class="section">
      <text class="section-title">{{ profileText.service_title }}</text>
      <view class="menu-grid">
        <view v-for="item in menus" :key="item.url" class="menu-item" @tap="go(item.url)">
          <text class="menu-icon">{{ item.icon }}</text>
          <text>{{ item.title }}</text>
        </view>
      </view>
    </view>

    <view class="invite-banner" @tap="go('/pages/rewards/invite/index')">
      <text class="title-sm invite-title">{{ profileText.invite_banner_title }}</text>
      <text class="meta-text">{{ inviteBannerText }}</text>
      <button class="secondary-button compact-button invite-button">{{ profileText.invite_banner_cta }}</button>
    </view>
    <CenterCreateTab />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { fetchInviteInfo } from '@/api';
import CenterCreateTab from '@/components/CenterCreateTab.vue';
import { useConfigStore, useUserStore } from '@/stores';
import type { InviteInfo } from '@/types';

const user = useUserStore();
const configStore = useConfigStore();
const balanceLoading = ref(true);
const balanceError = ref('');
const inviteInfo = ref<InviteInfo>({});
const inviteLoading = ref(true);
const avatarText = computed(() => user.profile?.nickname?.slice(0, 1) || '我');
const profileText = computed(() => configStore.config.profile);
const inviteBannerText = computed(() => {
  if (inviteLoading.value) {
    return profileText.value.invite_banner_loading_text;
  }
  if (inviteInfo.value.rules?.[0]) {
    return inviteInfo.value.rules[0];
  }
  if (inviteInfo.value.rewardDiamonds) {
    return `每位有效好友奖励 ${inviteInfo.value.rewardDiamonds} 钻石`;
  }
  return '查看后端配置的邀请奖励规则';
});
const menus = computed(() => [
  { title: profileText.value.menu_generation_history, icon: '◎', url: '/pages/history/index' },
  { title: profileText.value.menu_orders, icon: '▣', url: '/pages/orders/index' },
  { title: profileText.value.menu_recharge_records, icon: '◇', url: '/pages/recharge-records/index' },
  { title: profileText.value.menu_ad_rewards, icon: '♡', url: '/pages/rewards/ad/index' },
  { title: profileText.value.menu_invite, icon: '⇄', url: '/pages/rewards/invite/index' },
  { title: profileText.value.menu_wallet, icon: '✦', url: '/pages/wallet/diamond-records/index' }
]);

onMounted(() => {
  void configStore.loadConfig();
  user.hydrateProfileFromSession();
  void loadBalance();
  void loadInviteInfo();
});

async function loadBalance() {
  balanceLoading.value = true;
  balanceError.value = '';
  try {
    await user.refreshBalance();
  } catch (error) {
    balanceError.value = error instanceof Error ? error.message : '余额加载失败';
  } finally {
    balanceLoading.value = false;
  }
}

async function loadInviteInfo() {
  inviteLoading.value = true;
  try {
    inviteInfo.value = await fetchInviteInfo();
  } catch {
    inviteInfo.value = {};
  } finally {
    inviteLoading.value = false;
  }
}

function go(url: string) {
  uni.navigateTo({ url });
}
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.profile-page {
  padding-bottom: 144rpx;
}

.user-header {
  display: flex;
  align-items: center;
  gap: 32rpx;
  min-height: 160rpx;
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 112rpx;
  height: 112rpx;
  border-radius: 56rpx;
  background: #edebff;
  color: $brand-primary;
  font-size: 40rpx;
  font-weight: 600;
}

.diamond-card {
  min-height: 200rpx;
  padding: 40rpx;
  border-radius: 32rpx;
  background: $brand-gradient;
  box-shadow: $shadow-soft;
}

.diamond-label {
  font-size: 28rpx;
  line-height: 44rpx;
  color: rgba(255, 255, 255, 0.86);
}

.diamond-value {
  margin-top: 12rpx;
  font-size: 56rpx;
  line-height: 72rpx;
  font-weight: 700;
  color: #ffffff;
}

.diamond-note {
  display: block;
  margin-top: 12rpx;
  color: rgba(255, 255, 255, 0.78);
  font-size: 24rpx;
  line-height: 36rpx;
}

.recharge-button {
  min-width: 112rpx;
  min-height: 56rpx;
  border-radius: 28rpx;
  background: #ffffff;
  color: $brand-primary;
  font-size: 24rpx;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24rpx;
  padding: 32rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.menu-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  color: $text-title;
  font-size: 24rpx;
}

.menu-icon {
  color: $brand-primary;
  font-size: 36rpx;
  line-height: 44rpx;
}

.invite-banner {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-top: 32rpx;
  padding: 32rpx;
  border-radius: 32rpx;
  background: linear-gradient(135deg, rgba(108, 92, 231, 0.12) 0%, rgba(162, 155, 254, 0.22) 100%);
  box-shadow: $shadow-soft;
}

.invite-title {
  color: $brand-primary;
}

.invite-button {
  align-self: flex-start;
}
</style>
