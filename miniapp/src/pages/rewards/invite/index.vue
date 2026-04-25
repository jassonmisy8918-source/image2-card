<template>
  <view class="page">
    <view class="invite-hero">
      <text class="page-title">{{ configStore.config.invite.title }}</text>
      <text class="page-subtitle">{{ configStore.config.invite.subtitle }}</text>
    </view>

    <view class="card stack">
      <text class="meta-text">我的邀请码</text>
      <text class="invite-code">{{ inviteCode }}</text>
      <button class="primary-button" @tap="copyInviteCode">{{ configStore.config.invite.copy_button_text }}</button>
    </view>

    <view class="card stack">
      <view class="row-between">
        <text class="title-sm">{{ configStore.config.invite.rules_title }}</text>
        <text class="status-pill status-pill--success">已邀请 {{ inviteCount }} 人</text>
      </view>
      <text v-for="rule in inviteRules" :key="rule" class="meta-text">{{ rule }}</text>
    </view>

    <view class="section stack">
      <text class="section-title">邀请奖励记录</text>
      <view v-if="loading" class="card">
        <text class="meta-text">邀请记录加载中...</text>
      </view>
      <template v-else>
        <view v-for="item in items" :key="item.id" class="card">
          <view class="row-between">
            <text class="title-sm">{{ item.title || '邀请奖励' }}</text>
            <text class="status-pill status-pill--success">+{{ rewardAmount(item) }}</text>
          </view>
          <text class="meta-text">{{ item.createdAt ?? '-' }}</text>
        </view>
      </template>
      <EmptyState v-if="!loading && !items.length" :text="configStore.config.records.empty_text" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { fetchInviteInfo, fetchInviteRewardRecords } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { InviteInfo, RewardRecord } from '@/types';

const configStore = useConfigStore();
const inviteInfo = ref<InviteInfo>({});
const items = ref<RewardRecord[]>([]);
const loading = ref(true);

const inviteCode = computed(() => inviteInfo.value.inviteCode || '-');
const inviteCount = computed(() => inviteInfo.value.inviteCount ?? 0);
const inviteRules = computed(() => {
  if (inviteInfo.value.rules?.length) {
    return inviteInfo.value.rules;
  }

  const reward = inviteInfo.value.rewardDiamonds ?? 0;
  return [
    `好友使用你的邀请码注册后，你可获得 ${reward || '对应'} ${configStore.diamondUnit} 奖励。`,
    '奖励由后端规则控制，同一好友只会发放一次。',
    '邀请数据以服务端结算结果为准。'
  ];
});

onMounted(async () => {
  void configStore.loadConfig();
  await Promise.all([loadInviteInfo(), loadRecords()]);
});

async function loadInviteInfo() {
  try {
    inviteInfo.value = await fetchInviteInfo();
  } catch {
    inviteInfo.value = {};
  }
}

async function loadRecords() {
  loading.value = true;
  try {
    const result = await fetchInviteRewardRecords();
    items.value = result.items;
  } catch {
    items.value = [];
  } finally {
    loading.value = false;
  }
}

function copyInviteCode() {
  if (!inviteCode.value || inviteCode.value === '-') {
    uni.showToast({ title: '暂无邀请码', icon: 'none' });
    return;
  }

  uni.setClipboardData({
    data: inviteCode.value,
    success: () => {
      uni.showToast({ title: '邀请码已复制', icon: 'success' });
    }
  });
}

function rewardAmount(item: RewardRecord): number {
  return Number(item.rewardDiamonds ?? item.diamonds ?? 0);
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.invite-hero {
  min-height: 320rpx;
  padding: 40rpx;
  border-radius: 40rpx;
  background: $brand-gradient;
  color: #ffffff;
  box-shadow: $shadow-soft;
}

.invite-code {
  font-size: 56rpx;
  line-height: 72rpx;
  color: $brand-primary;
  font-weight: 700;
  letter-spacing: 4rpx;
}
</style>
