<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ configStore.config.records.orders_title }}</text>
      <text class="page-subtitle">{{ configStore.config.records.orders_subtitle }}</text>
    </view>
    <view v-if="syncNotice" class="card stack sync-notice">
      <text class="title-sm">{{ syncNotice }}</text>
      <text class="meta-text">订单状态以后端同步结果为准，若状态仍未更新可稍后刷新。</text>
      <button class="secondary-button compact-button" @tap="loadItems">刷新订单</button>
    </view>

    <view v-if="loading" class="card section">
      <text class="meta-text">{{ configStore.config.records.loading_text }}</text>
    </view>
    <view v-else-if="errorText" class="section stack">
      <EmptyState :text="errorText" />
      <button class="secondary-button" @tap="loadItems">{{ configStore.config.records.reload_text }}</button>
    </view>
    <view v-else-if="items.length" class="stack section">
      <view v-for="item in items" :key="item.id" class="card">
        <view class="row-between">
          <text class="title-sm">{{ item.title || item.packageName || '充值订单' }}</text>
          <text :class="['status-pill', statusClass(item.status)]">{{ statusText(item.status) }}</text>
        </view>
        <view class="order-meta">
          <text class="meta-text">订单号：{{ item.orderNo ?? item.id }}</text>
          <text class="meta-text">金额：{{ formatAmount(item) }}</text>
          <text class="meta-text">钻石：+{{ item.diamonds }}</text>
          <text class="meta-text">{{ item.createdAt ?? '-' }}</text>
        </view>
      </view>
    </view>
    <view v-else class="section stack">
      <EmptyState :text="configStore.config.records.empty_text" />
      <button class="secondary-button" @tap="goRecharge">去充值</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchOrders } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { OrderRecord } from '@/types';

const configStore = useConfigStore();
const items = ref<OrderRecord[]>([]);
const loading = ref(true);
const errorText = ref('');
const syncNotice = ref('');

onLoad((query) => {
  if (query?.fromPayment === 'failed') {
    syncNotice.value = '支付未完成，正在展示后端订单同步状态';
  } else if (query?.fromPayment === 'pending') {
    syncNotice.value = '订单已创建，等待后端支付参数和订单状态同步';
  }
});

onMounted(() => {
  void configStore.loadConfig();
  void loadItems();
});

async function loadItems() {
  loading.value = true;
  errorText.value = '';
  try {
    const result = await fetchOrders();
    items.value = result.items;
  } catch (error) {
    items.value = [];
    errorText.value = error instanceof Error ? error.message : '订单加载失败';
  } finally {
    loading.value = false;
  }
}

function statusText(status: string): string {
  const map: Record<string, string> = {
    pending: '待支付',
    paid: '已支付',
    closed: '已关闭',
    refunded: '已退款'
  };

  return map[status] ?? status;
}

function statusClass(status: string): string {
  if (status === 'paid') {
    return 'status-pill--success';
  }

  if (status === 'pending') {
    return 'status-pill--warning';
  }

  return 'status-pill--danger';
}

function formatAmount(item: OrderRecord): string {
  const cents = item.amountCents;
  if (typeof cents === 'number') {
    return `¥${(cents / 100).toFixed(2)}`;
  }

  return typeof item.amount === 'number' ? `¥${item.amount.toFixed(2)}` : '-';
}

function goRecharge() {
  uni.navigateTo({ url: '/pages/wallet/balance/index' });
}
</script>

<style scoped lang="scss">
.order-meta {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-top: 16rpx;
}

.sync-notice {
  margin-top: 32rpx;
}
</style>
