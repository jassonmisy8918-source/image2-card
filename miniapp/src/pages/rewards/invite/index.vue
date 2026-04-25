<template>
  <view class="page">
    <view class="invite-hero">
      <text class="page-title">{{ configStore.config.invite.title }}</text>
      <text class="page-subtitle">{{ configStore.config.invite.subtitle }}</text>
    </view>

    <view class="card stack">
      <template v-if="infoLoading">
        <text class="meta-text">邀请资料加载中...</text>
      </template>
      <view v-else-if="infoError" class="stack">
        <EmptyState :text="infoError" />
        <button class="secondary-button" @tap="loadInviteInfo">重新加载邀请资料</button>
      </view>
      <template v-else>
        <text class="meta-text">{{ configStore.config.invite.code_label }}</text>
        <text class="invite-code">{{ inviteCode }}</text>
        <button class="primary-button" :disabled="!hasInviteCode" @tap="copyInviteCode">
          {{ configStore.config.invite.copy_button_text }}
        </button>
      </template>
    </view>

    <view v-if="!infoLoading && !infoError" class="card stack">
      <view class="row-between">
        <text class="title-sm">{{ configStore.config.invite.rules_title }}</text>
        <text class="status-pill status-pill--success">已邀请 {{ inviteCount }} 人</text>
      </view>
      <text v-for="rule in inviteRules" :key="rule" class="meta-text">{{ rule }}</text>
    </view>

    <view class="section stack">
      <text class="section-title">{{ configStore.config.invite.records_title }}</text>
      <view v-if="loading" class="card">
        <text class="meta-text">{{ configStore.config.records.loading_text }}</text>
      </view>
      <view v-else-if="recordsError" class="stack">
        <EmptyState :text="recordsError" />
        <button class="secondary-button" @tap="loadRecords">{{ configStore.config.records.reload_text }}</button>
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
      <EmptyState v-if="!loading && !recordsError && !items.length" :text="configStore.config.records.empty_text" />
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
const infoLoading = ref(true);
const infoError = ref('');
const loading = ref(true);
const recordsError = ref('');

const inviteCode = computed(() => inviteInfo.value.inviteCode || '-');
const hasInviteCode = computed(() => Boolean(inviteInfo.value.inviteCode));
const inviteCount = computed(() => inviteInfo.value.inviteCount ?? 0);
const inviteRules = computed(() => {
  const backendRules = inviteInfo.value.rules?.filter((rule) => rule.trim().length > 0) ?? [];
  if (backendRules.length) {
    return backendRules;
  }

  const rules = [
    '邀请关系、有效好友和奖励发放以后端记录为准。'
  ];
  if (inviteInfo.value.rewardDiamonds && inviteInfo.value.rewardDiamonds > 0) {
    rules.push(`每位有效好友奖励 ${inviteInfo.value.rewardDiamonds} ${configStore.diamondUnit}，实际到账以后端记录为准。`);
  } else {
    rules.push('奖励数量以后端 profile 配置为准，页面不预设固定奖励。');
  }

  return rules;
});

onMounted(async () => {
  void configStore.loadConfig();
  await Promise.all([loadInviteInfo(), loadRecords()]);
});

async function loadInviteInfo() {
  infoLoading.value = true;
  infoError.value = '';
  try {
    inviteInfo.value = await fetchInviteInfo();
  } catch (error) {
    inviteInfo.value = {};
    infoError.value = error instanceof Error ? error.message : '邀请资料加载失败';
  } finally {
    infoLoading.value = false;
  }
}

async function loadRecords() {
  loading.value = true;
  recordsError.value = '';
  try {
    const result = await fetchInviteRewardRecords();
    items.value = result.items;
  } catch (error) {
    items.value = [];
    recordsError.value = error instanceof Error ? error.message : '邀请奖励记录加载失败';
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
