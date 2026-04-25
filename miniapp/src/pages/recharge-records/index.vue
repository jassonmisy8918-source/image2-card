<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ configStore.config.records.recharge_title }}</text>
      <text class="page-subtitle">所有成功到账的充值记录</text>
    </view>

    <view v-if="loading" class="card section">
      <text class="meta-text">充值记录加载中...</text>
    </view>
    <view v-else-if="errorText" class="section stack">
      <EmptyState :text="errorText" />
      <button class="secondary-button" @tap="loadItems">重新加载</button>
    </view>
    <view v-else-if="items.length" class="stack section">
      <view v-for="item in items" :key="item.id" class="card">
        <view class="row-between">
          <text class="title-sm">{{ item.packageName ?? item.title ?? '充值到账' }}</text>
          <text class="value-small">+{{ item.diamonds }} {{ configStore.diamondUnit }}</text>
        </view>
        <view class="row-between record-meta">
          <text class="meta-text">{{ formatAmount(item) }}</text>
          <text class="meta-text">{{ item.createdAt ?? '-' }}</text>
        </view>
      </view>
    </view>
    <EmptyState v-else :text="configStore.config.records.empty_text" />
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { fetchRechargeRecords } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { RechargeRecord } from '@/types';

const configStore = useConfigStore();
const items = ref<RechargeRecord[]>([]);
const loading = ref(true);
const errorText = ref('');

onMounted(() => {
  void configStore.loadConfig();
  void loadItems();
});

async function loadItems() {
  loading.value = true;
  errorText.value = '';
  try {
    const result = await fetchRechargeRecords();
    items.value = result.items;
  } catch (error) {
    items.value = [];
    errorText.value = error instanceof Error ? error.message : '充值记录加载失败';
  } finally {
    loading.value = false;
  }
}

function formatAmount(item: RechargeRecord): string {
  const cents = item.amountCents;
  if (typeof cents === 'number') {
    return `¥${(cents / 100).toFixed(2)}`;
  }

  return typeof item.amount === 'number' ? `¥${item.amount.toFixed(2)}` : '-';
}
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.value-small {
  font-size: 28rpx;
  line-height: 40rpx;
  color: $brand-success;
  font-weight: 700;
}

.record-meta {
  margin-top: 16rpx;
}
</style>
