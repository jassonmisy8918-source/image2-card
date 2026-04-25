<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ configStore.config.reward.ad_title }}</text>
      <text class="page-subtitle">{{ configStore.config.reward.ad_subtitle }}</text>
    </view>

    <view class="card video-card">
      <view class="video-icon">▶</view>
      <text class="title-sm">激励视频</text>
      <text v-if="profileError" class="error-text">{{ profileError }}</text>
      <text v-else class="meta-text">
        今日已领取 {{ todayClaimed }}/{{ dailyLimit || '不限' }} 次，每次奖励 {{ rewardDiamonds }} {{ configStore.diamondUnit }}
      </text>
      <button class="primary-button" :disabled="watching || !canWatch" @tap="watchAd">
        {{ watching ? '播放中...' : configStore.config.reward.watch_button_text }}
      </button>
      <text v-if="!canWatch" class="meta-text">{{ disabledText }}</text>
    </view>

    <view class="section stack">
      <text class="section-title">{{ configStore.config.records.reward_title }}</text>
      <view v-if="recordsLoading" class="card">
        <text class="meta-text">奖励记录加载中...</text>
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
      <EmptyState v-if="!recordsLoading && !items.length" :text="configStore.config.records.empty_text" />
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
const items = ref<RewardRecord[]>([]);
const watching = ref(false);
const recordsLoading = ref(true);

const adUnitId = computed(() => profile.value?.adUnitId ?? '');
const rewardDiamonds = computed(() => Number(profile.value?.rewardDiamonds ?? 0));
const dailyLimit = computed(() => Number(profile.value?.dailyLimit ?? 0));
const todayClaimed = computed(() => Number(profile.value?.todayClaimed ?? 0));
const canWatch = computed(() => {
  const enabled = profile.value?.isEnabled ?? true;
  return Boolean(enabled && adUnitId.value && (dailyLimit.value === 0 || todayClaimed.value < dailyLimit.value));
});
const disabledText = computed(() => {
  if (profileError.value) {
    return '请稍后重新进入页面';
  }
  if (!adUnitId.value) {
    return '后台暂未配置广告位';
  }
  if (dailyLimit.value > 0 && todayClaimed.value >= dailyLimit.value) {
    return '今日奖励次数已用完';
  }
  return '广告奖励暂未启用';
});

onMounted(async () => {
  void configStore.loadConfig();
  await Promise.all([loadProfile(), loadRecords()]);
});

async function loadProfile() {
  profileError.value = '';
  try {
    profile.value = await fetchAdRewardProfile();
  } catch {
    profile.value = null;
    profileError.value = '广告奖励配置加载失败';
  }
}

async function loadRecords() {
  recordsLoading.value = true;
  try {
    const result = await fetchAdRewardRecords();
    items.value = result.items;
  } catch {
    items.value = [];
  } finally {
    recordsLoading.value = false;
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
