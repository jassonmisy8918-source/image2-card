<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ configStore.config.reward.ad_title }}</text>
      <text class="page-subtitle">{{ configStore.config.reward.ad_subtitle }}</text>
    </view>

    <view class="section card stack">
      <view class="row-between">
        <text class="title-sm">{{ configStore.config.reward.progress_title }}</text>
        <button class="secondary-button compact-button" :disabled="profileLoading || recordsLoading" @tap="refreshProgress">
          {{ profileLoading || recordsLoading ? '刷新中...' : '刷新进度' }}
        </button>
      </view>
      <view class="progress-grid">
        <view class="progress-item">
          <text class="progress-value">{{ todayClaimed }}</text>
          <text class="meta-text">{{ configStore.config.reward.claimed_label }}</text>
        </view>
        <view class="progress-item">
          <text class="progress-value">{{ remainingText }}</text>
          <text class="meta-text">{{ configStore.config.reward.remaining_label }}</text>
        </view>
        <view class="progress-item">
          <text class="progress-value">{{ rewardDiamonds || '-' }}</text>
          <text class="meta-text">{{ configStore.config.reward.per_reward_label }}</text>
        </view>
      </view>
      <view class="latest-record">
        <view class="row-between">
          <text class="meta-text">{{ configStore.config.reward.latest_record_title }}</text>
          <text v-if="latestRecord" :class="['status-pill', rewardStatusClass(latestRecord.status)]">
            {{ rewardStatusText(latestRecord.status) }}
          </text>
        </view>
        <template v-if="recordsLoading">
          <text class="meta-text">{{ configStore.config.records.loading_text }}</text>
        </template>
        <template v-else-if="latestRecord">
          <text class="title-sm">{{ latestRecord.title || '广告奖励' }}</text>
          <text class="meta-text">
            +{{ rewardAmount(latestRecord) }} {{ configStore.diamondUnit }} · {{ latestRecord.createdAt ?? '-' }}
          </text>
        </template>
        <text v-else class="meta-text">{{ configStore.config.reward.no_record_text }}</text>
      </view>
    </view>

    <view class="card video-card">
      <view class="video-icon">▶</view>
      <text class="title-sm">{{ configStore.config.reward.video_title }}</text>
      <text v-if="profileLoading" class="meta-text">{{ configStore.config.reward.profile_loading_text }}</text>
      <text v-else-if="profileError" class="error-text">{{ profileError }}</text>
      <text v-else class="meta-text">
        今日已领取 {{ todayClaimed }}/{{ dailyLimit || '不限' }} 次，每次奖励 {{ rewardDiamonds }} {{ configStore.diamondUnit }}
      </text>
      <button class="primary-button" :disabled="watching || profileLoading || !canWatch" @tap="watchAd">
        {{ watching ? '播放中...' : configStore.config.reward.watch_button_text }}
      </button>
      <text v-if="!profileLoading && !canWatch" class="meta-text">{{ disabledText }}</text>
      <button v-if="profileError" class="secondary-button compact-button" @tap="loadProfile">重新加载配置</button>
    </view>

    <view class="section card stack">
      <view class="row-between">
        <text class="title-sm">{{ configStore.config.reward.rules_title }}</text>
        <text class="status-pill status-pill--warning">{{ configStore.config.reward.backend_config_badge }}</text>
      </view>
      <template v-if="profileLoading">
        <text class="meta-text">{{ configStore.config.reward.rules_loading_text }}</text>
      </template>
      <view v-else-if="profileError" class="stack">
        <EmptyState :text="profileError" />
        <button class="secondary-button compact-button" @tap="loadProfile">{{ configStore.config.reward.rules_reload_text }}</button>
      </view>
      <template v-else>
        <text v-for="rule in adRules" :key="rule" class="meta-text">{{ rule }}</text>
      </template>
    </view>

    <view class="section stack">
      <text class="section-title">{{ configStore.config.records.reward_title }}</text>
      <view v-if="recordsLoading" class="card">
        <text class="meta-text">{{ configStore.config.records.loading_text }}</text>
      </view>
      <view v-else-if="recordsError" class="stack">
        <EmptyState :text="recordsError" />
        <button class="secondary-button" @tap="loadRecords">{{ configStore.config.records.reload_text }}</button>
      </view>
      <template v-else>
        <view v-for="item in items" :key="item.id" class="card">
          <view class="row-between">
            <text class="title-sm">{{ item.title || '广告奖励' }}</text>
            <text class="status-pill status-pill--success">+{{ rewardAmount(item) }}</text>
          </view>
          <text class="meta-text">{{ item.createdAt ?? '-' }}</text>
        </view>
      </template>
      <EmptyState v-if="!recordsLoading && !recordsError && !items.length" :text="configStore.config.records.empty_text" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { claimAdReward, fetchAdRewardProfile, fetchAdRewardRecords } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { AdRewardProfile, RewardRecord } from '@/types';

interface RewardedVideoAd {
  load: () => Promise<void>;
  show: () => Promise<void>;
  onClose: (callback: (result: { isEnded?: boolean }) => void) => void;
  offClose?: (callback?: (result: { isEnded?: boolean }) => void) => void;
  onError: (callback: (error: unknown) => void) => void;
  offError?: (callback?: (error: unknown) => void) => void;
}

const configStore = useConfigStore();
const profile = ref<AdRewardProfile | null>(null);
const profileError = ref('');
const profileLoading = ref(true);
const items = ref<RewardRecord[]>([]);
const watching = ref(false);
const recordsLoading = ref(true);
const recordsError = ref('');

const adUnitId = computed(() => profile.value?.adUnitId ?? '');
const rewardDiamonds = computed(() => Number(profile.value?.rewardDiamonds ?? 0));
const dailyLimit = computed(() => Number(profile.value?.dailyLimit ?? 0));
const todayClaimed = computed(() => Number(profile.value?.todayClaimed ?? 0));
const remainingText = computed(() => {
  if (!profile.value || dailyLimit.value <= 0) {
    return '不限';
  }

  return String(Math.max(dailyLimit.value - todayClaimed.value, 0));
});
const latestRecord = computed(() => items.value[0]);
const adRules = computed(() => {
  const backendRules = profile.value?.rules?.filter((rule) => rule.trim().length > 0) ?? [];
  if (backendRules.length) {
    return backendRules;
  }

  if (!profile.value) {
    return [];
  }

  const rules = ['完整观看激励视频后，由后端校验并发放奖励。'];
  rules.push(
    rewardDiamonds.value > 0
      ? `每次完成可获得 ${rewardDiamonds.value} ${configStore.diamondUnit}，实际到账以后端记录为准。`
      : '每次奖励数量以后端 profile 配置为准，页面不预设固定奖励。'
  );
  rules.push(
    dailyLimit.value > 0
      ? `每日最多可领取 ${dailyLimit.value} 次，剩余次数以后端 profile 为准。`
      : '每日次数限制以后端 profile 为准。'
  );

  return rules;
});
const canWatch = computed(() => {
  if (!profile.value) {
    return false;
  }
  const enabled = profile.value?.isEnabled ?? true;
  return Boolean(enabled && adUnitId.value && (dailyLimit.value === 0 || todayClaimed.value < dailyLimit.value));
});
const disabledText = computed(() => {
  if (!profile.value && !profileError.value) {
    return configStore.config.reward.profile_loading_text;
  }
  if (profileError.value) {
    return '请稍后重新进入页面';
  }
  if (!adUnitId.value) {
    return configStore.config.reward.no_ad_unit_text;
  }
  if (dailyLimit.value > 0 && todayClaimed.value >= dailyLimit.value) {
    return configStore.config.reward.daily_limit_reached_text;
  }
  return configStore.config.reward.disabled_text;
});

onMounted(async () => {
  void configStore.loadConfig();
  await Promise.all([loadProfile(), loadRecords()]);
});

async function loadProfile() {
  profileLoading.value = true;
  profileError.value = '';
  try {
    profile.value = await fetchAdRewardProfile();
  } catch (error) {
    profile.value = null;
    profileError.value = error instanceof Error ? error.message : configStore.config.reward.profile_error_text;
  } finally {
    profileLoading.value = false;
  }
}

async function loadRecords() {
  recordsLoading.value = true;
  recordsError.value = '';
  try {
    const result = await fetchAdRewardRecords();
    items.value = result.items;
  } catch (error) {
    items.value = [];
    recordsError.value = error instanceof Error ? error.message : '奖励记录加载失败';
  } finally {
    recordsLoading.value = false;
  }
}

async function refreshProgress() {
  await Promise.all([loadProfile(), loadRecords()]);
  if (!profileError.value && !recordsError.value) {
    uni.showToast({ title: '进度已刷新', icon: 'success' });
  }
}

async function watchAd() {
  if (!canWatch.value) {
    uni.showToast({ title: disabledText.value, icon: 'none' });
    return;
  }

  const creator = (uni as unknown as {
    createRewardedVideoAd?: (options: { adUnitId: string }) => RewardedVideoAd;
  }).createRewardedVideoAd;

  if (!creator) {
    uni.showToast({ title: '当前环境不支持激励视频', icon: 'none' });
    return;
  }

  watching.value = true;
  const ad = creator({ adUnitId: adUnitId.value });

  const finished = await new Promise<boolean>((resolve) => {
    const closeHandler = (result: { isEnded?: boolean }) => {
      ad.offClose?.(closeHandler);
      resolve(Boolean(result.isEnded));
    };
    const errorHandler = () => {
      ad.offError?.(errorHandler);
      resolve(false);
    };

    ad.onClose(closeHandler);
    ad.onError(errorHandler);
    ad.show().catch(() => {
      ad.load().then(() => ad.show()).catch(errorHandler);
    });
  });

  try {
    if (!finished) {
      uni.showToast({ title: '看完视频后才能领取奖励', icon: 'none' });
      return;
    }

    await claimAdReward({
      rewardToken: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      adUnitId: adUnitId.value
    });
    uni.showToast({ title: configStore.config.reward.claim_success_text, icon: 'success' });
    await Promise.all([loadProfile(), loadRecords()]);
  } catch {
    uni.showToast({ title: '奖励领取失败', icon: 'none' });
  } finally {
    watching.value = false;
  }
}

function rewardAmount(item: RewardRecord): number {
  return Number(item.rewardDiamonds ?? item.diamonds ?? rewardDiamonds.value);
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
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.video-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
  margin-top: 32rpx;
  text-align: center;
}

.progress-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16rpx;
}

.progress-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  min-height: 128rpx;
  padding: 24rpx 16rpx;
  border-radius: 16rpx;
  background: rgba(108, 92, 231, 0.1);
}

.progress-value {
  color: $brand-primary;
  font-size: 40rpx;
  font-weight: 700;
  line-height: 52rpx;
}

.latest-record {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding-top: 16rpx;
  border-top: 2rpx solid $border-color;
}

.video-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 160rpx;
  height: 160rpx;
  border-radius: 80rpx;
  background: rgba(108, 92, 231, 0.12);
  color: $brand-primary;
  font-size: 56rpx;
}

.error-text {
  color: $brand-danger;
  font-size: 24rpx;
  line-height: 36rpx;
}
</style>
