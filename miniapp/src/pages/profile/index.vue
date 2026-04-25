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
      <text class="diamond-label">钻石余额</text>
      <view class="row-between">
        <text class="diamond-value">💎 {{ user.balance?.diamonds ?? 0 }}</text>
        <button class="recharge-button">充值</button>
      </view>
    </view>

    <view class="section">
      <text class="section-title">我的服务</text>
      <view class="menu-grid">
        <view v-for="item in menus" :key="item.url" class="menu-item" @tap="go(item.url)">
          <text class="menu-icon">{{ item.icon }}</text>
          <text>{{ item.title }}</text>
        </view>
      </view>
    </view>

    <view class="invite-banner" @tap="go('/pages/rewards/invite/index')">
      <text class="title-sm">邀请好友得钻石</text>
      <text class="meta-text">最高可得 1000 钻石奖励</text>
      <button class="secondary-button compact-button">去邀请</button>
    </view>
    <CenterCreateTab />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';

import CenterCreateTab from '@/components/CenterCreateTab.vue';
import { useUserStore } from '@/stores';

const user = useUserStore();
const avatarText = computed(() => user.profile?.nickname?.slice(0, 1) || '我');
const menus = [
  { title: '生成历史', icon: '◎', url: '/pages/history/index' },
  { title: '订单记录', icon: '▣', url: '/pages/orders/index' },
  { title: '充值记录', icon: '◇', url: '/pages/recharge-records/index' },
  { title: '广告奖励', icon: '♡', url: '/pages/rewards/ad/index' },
  { title: '邀请好友', icon: '⇄', url: '/pages/rewards/invite/index' },
  { title: '钻石流水', icon: '✦', url: '/pages/wallet/diamond-records/index' }
];

onMounted(() => {
  void user.refreshBalance();
});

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
  background: #ffffff;
  box-shadow: $shadow-soft;
}
</style>
