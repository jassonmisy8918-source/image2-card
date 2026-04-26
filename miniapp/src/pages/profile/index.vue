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

    <view class="section status-section">
      <view class="row-between section-heading">
        <text class="section-title">{{ profileText.recent_status_title }}</text>
        <text class="meta-text">{{ statusSummary }}</text>
      </view>
      <view class="status-grid">
        <view v-for="item in statusCards" :key="item.url" class="status-card" @tap="go(item.url)">
          <view class="row-between">
            <text class="status-card__label">{{ item.label }}</text>
            <text :class="['status-pill', item.toneClass]">{{ item.badge }}</text>
          </view>
          <text class="status-card__value">{{ item.value }}</text>
          <text class="meta-text">{{ item.hint }}</text>
        </view>
      </view>
    </view>

    <view class="section card stack">
      <view class="row-between">
        <text class="title-sm">{{ profileText.rules_title }}</text>
        <text class="status-pill status-pill--warning">后端配置</text>
      </view>
      <text v-if="configStore.error" class="error-text">{{ profileText.config_error_text }}</text>
      <text class="meta-text">{{ inviteRuleSummary }}</text>
      <text class="meta-text">{{ adRewardRuleSummary }}</text>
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

import { fetchAdRewardRecords, fetchInviteInfo, fetchMyGenerations } from '@/api';
import CenterCreateTab from '@/components/CenterCreateTab.vue';
import { useConfigStore, useUserStore } from '@/stores';
import type { GenerationTask, InviteInfo, RewardRecord } from '@/types';

const user = useUserStore();
const configStore = useConfigStore();
const balanceLoading = ref(true);
const balanceError = ref('');
const inviteInfo = ref<InviteInfo>({});
const inviteLoading = ref(true);
const recentTasks = ref<GenerationTask[]>([]);
const rewardRecords = ref<RewardRecord[]>([]);
const statusLoading = ref(true);
const avatarText = computed(() => user.profile?.nickname?.slice(0, 1) || '我');
const profileText = computed(() => configStore.config.profile);
const latestTask = computed(() => recentTasks.value[0]);
const latestReward = computed(() => rewardRecords.value[0]);
const statusSummary = computed(() => (statusLoading.value ? profileText.value.status_loading_text : profileText.value.status_ready_text));
const statusCards = computed(() => [
  {
    label: '生成历史',
    value: latestTask.value ? taskName(latestTask.value) : profileText.value.generation_empty_text,
    hint: latestTask.value?.createdAt ?? profileText.value.generation_empty_hint,
    badge: latestTask.value ? taskStatusText(latestTask.value.status) : '未开始',
    toneClass: latestTask.value ? taskStatusClass(latestTask.value.status) : 'status-pill--warning',
    url: latestTask.value ? `/pages/generate/status/index?id=${latestTask.value.id}` : '/pages/history/index'
  },
  {
    label: '广告奖励',
    value: latestReward.value ? `+${rewardAmount(latestReward.value)} ${configStore.diamondUnit}` : profileText.value.ad_reward_empty_text,
    hint: latestReward.value?.createdAt ?? profileText.value.ad_reward_empty_hint,
    badge: latestReward.value ? rewardStatusText(latestReward.value.status) : '可领取',
    toneClass: latestReward.value ? rewardStatusClass(latestReward.value.status) : 'status-pill--success',
    url: '/pages/rewards/ad/index'
  },
  {
    label: '邀请奖励',
    value: inviteLoading.value ? profileText.value.invite_empty_text : `已邀请 ${inviteInfo.value.inviteCount ?? 0} 人`,
    hint: inviteInfo.value.rewardDiamonds ? `每位有效好友奖励 ${inviteInfo.value.rewardDiamonds} ${configStore.diamondUnit}` : profileText.value.invite_empty_hint,
    badge: inviteInfo.value.inviteCode ? '已开通' : '待获取',
    toneClass: inviteInfo.value.inviteCode ? 'status-pill--success' : 'status-pill--warning',
    url: '/pages/rewards/invite/index'
  }
]);
const inviteRuleSummary = computed(() => {
  if (inviteLoading.value) {
    return profileText.value.invite_empty_text;
  }
  if (inviteInfo.value.rules?.[0]) {
    return inviteInfo.value.rules[0];
  }
  if (inviteInfo.value.rewardDiamonds) {
    return `邀请有效好友奖励 ${inviteInfo.value.rewardDiamonds} ${configStore.diamondUnit}`;
  }
  return profileText.value.invite_empty_hint;
});
const adRewardRuleSummary = computed(() => {
  if (latestReward.value) {
    return `最近广告奖励 +${rewardAmount(latestReward.value)} ${configStore.diamondUnit}`;
  }
  return profileText.value.ad_reward_empty_hint;
});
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
  { title: profileText.value.menu_wallet, icon: '✦', url: '/pages/wallet/diamond-records/index' },
  { title: '问题反馈', icon: '？', url: '/pages/support/tickets/index' }
]);
const tabBarPages = new Set(['/pages/home/index', '/pages/category/index', '/pages/generate/upload/index', '/pages/history/index', '/pages/profile/index']);

onMounted(() => {
  void configStore.loadConfig();
  user.hydrateProfileFromSession();
  void loadBalance();
  void loadInviteInfo();
  void loadRecentStatus();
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

async function loadRecentStatus() {
  statusLoading.value = true;
  try {
    const [tasksResult, rewardsResult] = await Promise.allSettled([fetchMyGenerations(), fetchAdRewardRecords()]);
    recentTasks.value = tasksResult.status === 'fulfilled' ? tasksResult.value.items.slice(0, 3) : [];
    rewardRecords.value = rewardsResult.status === 'fulfilled' ? rewardsResult.value.items.slice(0, 3) : [];
  } finally {
    statusLoading.value = false;
  }
}

function taskName(item: GenerationTask): string {
  return item.imageTypeName ?? String(item.imageTypeId ?? 'AI 图片');
}

function taskStatusText(status: GenerationTask['status']): string {
  const map: Record<string, string> = {
    pending: '等待中',
    queued: '排队中',
    processing: '生成中',
    done: '已完成',
    succeeded: '已完成',
    failed: '失败',
    cancelled: '已取消'
  };

  return map[status] ?? status;
}

function taskStatusClass(status: GenerationTask['status']): string {
  if (status === 'failed' || status === 'cancelled') {
    return 'status-pill--danger';
  }
  if (status === 'pending' || status === 'queued' || status === 'processing') {
    return 'status-pill--warning';
  }

  return 'status-pill--success';
}

function rewardAmount(item: RewardRecord): number {
  return Number(item.rewardDiamonds ?? item.diamonds ?? 0);
}

function rewardStatusText(status?: RewardRecord['status']): string {
  const map: Record<string, string> = {
    granted: '已到账',
    pending: '处理中',
    failed: '失败'
  };

  return status ? map[status] ?? status : '已记录';
}

function rewardStatusClass(status?: RewardRecord['status']): string {
  if (status === 'failed') {
    return 'status-pill--danger';
  }
  if (status === 'pending') {
    return 'status-pill--warning';
  }

  return 'status-pill--success';
}

function go(url: string) {
  if (tabBarPages.has(url)) {
    uni.switchTab({ url });
    return;
  }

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

.status-section {
  margin-top: 32rpx;
}

.section-heading {
  margin-bottom: 24rpx;
}

.section-heading .section-title {
  margin-bottom: 0;
}

.status-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16rpx;
}

.status-card {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  padding: 24rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.status-card__label {
  color: $text-muted;
  font-size: 24rpx;
  line-height: 36rpx;
}

.status-card__value {
  color: $text-title;
  font-size: 32rpx;
  font-weight: 500;
  line-height: 48rpx;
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

.error-text {
  color: $brand-danger;
  font-size: 24rpx;
  line-height: 36rpx;
}
</style>
