<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ configStore.config.records.recharge_title }}</text>
      <text class="page-subtitle">{{ configStore.config.records.recharge_subtitle }}</text>
    </view>
    <view v-if="syncNotice" class="card stack sync-notice">
      <text class="title-sm">{{ syncNotice }}</text>
      <text class="meta-text">记录来自后端接口，若刚支付完成仍未出现，请稍后重新加载。</text>
      <button class="secondary-button compact-button" @tap="loadItems">刷新记录</button>
    </view>

    <view class="tabs">
      <view
        v-for="tab in statusTabs"
        :key="tab.value"
        :class="['tab', { 'tab--active': activeStatus === tab.value }]"
        @tap="activeStatus = tab.value"
      >
        {{ tab.label }}
      </view>
    </view>

    <view v-if="loading" class="card section">
      <text class="meta-text">{{ configStore.config.records.loading_text }}</text>
    </view>
    <view v-else-if="errorText" class="section stack">
      <EmptyState :text="errorText" />
      <button class="secondary-button" @tap="loadItems">{{ configStore.config.records.reload_text }}</button>
    </view>
    <view v-else-if="filteredItems.length" class="stack section">
      <view v-for="item in filteredItems" :key="item.id" class="card recharge-record-card" @tap="goOrder(item)">
        <view class="row-between">
          <text class="title-sm">{{ item.packageName ?? item.title ?? '充值到账' }}</text>
          <text :class="['status-pill', statusClass(item.status)]">{{ statusText(item.status) }}</text>
        </view>
        <text class="value-small">+{{ item.diamonds }} {{ configStore.diamondUnit }}</text>
        <view class="row-between record-meta">
          <text class="meta-text">{{ formatAmount(item) }}</text>
          <text class="meta-text">{{ item.createdAt ?? '-' }}</text>
        </view>
        <view class="record-detail">
          <text class="meta-text">订单号：{{ item.orderNo || item.id }}</text>
          <text v-if="item.paidAt" class="meta-text">到账时间：{{ item.paidAt }}</text>
          <text v-if="item.closedAt" class="meta-text">关闭时间：{{ item.closedAt }}</text>
          <text v-if="item.refundedAt" class="meta-text">退款时间：{{ item.refundedAt }}</text>
        </view>
        <view class="record-actions">
          <button
            v-if="canSync(item)"
            class="secondary-button compact-button"
            :loading="syncingRecordId === String(item.id)"
            :disabled="Boolean(syncingRecordId)"
            @tap.stop="syncRecord(item)"
          >
            同步状态
          </button>
          <button class="secondary-button compact-button" @tap.stop="copyOrderNo(item)">复制订单号</button>
          <button class="secondary-button compact-button" @tap.stop="goOrder(item)">查看订单</button>
        </view>
      </view>
    </view>
    <EmptyState v-else :text="configStore.config.records.empty_text" />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchRechargeRecords, syncRechargeOrder } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { OrderRecord, RechargeRecord } from '@/types';

const configStore = useConfigStore();
const items = ref<RechargeRecord[]>([]);
const loading = ref(true);
const errorText = ref('');
const syncNotice = ref('');
const activeStatus = ref('all');
const syncingRecordId = ref('');
const statusTabs = [
  { label: '全部', value: 'all' },
  { label: '待同步', value: 'pending' },
  { label: '已到账', value: 'paid' },
  { label: '异常', value: 'abnormal' }
];
const filteredItems = computed(() => {
  if (activeStatus.value === 'pending') {
    return items.value.filter((item) => item.status === 'pending');
  }
  if (activeStatus.value === 'paid') {
    return items.value.filter((item) => item.status === 'paid');
  }
  if (activeStatus.value === 'abnormal') {
    return items.value.filter((item) => ['closed', 'refunded', 'refund_pending', 'refund_failed'].includes(item.status ?? ''));
  }

  return items.value;
});

onLoad((query) => {
  if (query?.fromPayment === 'success') {
    syncNotice.value = '支付结果已返回，正在展示后端同步后的充值记录';
    activeStatus.value = 'paid';
  }
  if (query?.fromPayment === 'pending') {
    syncNotice.value = '订单已创建，等待后端同步支付结果';
    activeStatus.value = 'pending';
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

function statusText(status?: string): string {
  const map: Record<string, string> = {
    pending: '待同步',
    paid: '已到账',
    closed: '已关闭',
    refunded: '已退款',
    refund_pending: '退款中',
    refund_failed: '退款异常'
  };

  return status ? map[status] ?? status : '待同步';
}

function statusClass(status?: string): string {
  if (status === 'paid') {
    return 'status-pill--success';
  }
  if (status === 'pending' || status === 'refund_pending') {
    return 'status-pill--warning';
  }

  return 'status-pill--danger';
}

function canSync(item: RechargeRecord): boolean {
  return item.status === 'pending';
}

async function syncRecord(item: RechargeRecord) {
  if (!canSync(item) || syncingRecordId.value) {
    return;
  }

  syncingRecordId.value = String(item.id);
  try {
    const result = await syncRechargeOrder(item.id);
    replaceRecord(result.order);
    activeStatus.value = statusTabForOrder(result.order.status);
    syncNotice.value = `订单 ${result.order.orderNo ?? result.order.id} 已同步为：${statusText(result.order.status)}`;
    uni.showToast({ title: '状态已同步', icon: 'success' });
  } catch (error) {
    syncNotice.value = error instanceof Error ? error.message : '同步失败，请稍后重试';
    uni.showToast({ title: '同步失败', icon: 'none' });
  } finally {
    syncingRecordId.value = '';
  }
}

function replaceRecord(order: OrderRecord) {
  const index = items.value.findIndex((item) => String(item.id) === String(order.id));
  const nextRecord = orderToRechargeRecord(order);
  if (index >= 0) {
    items.value.splice(index, 1, { ...items.value[index], ...nextRecord });
  }
}

function orderToRechargeRecord(order: OrderRecord): RechargeRecord {
  return {
    id: order.id,
    orderNo: order.orderNo,
    packageName: order.packageName ?? order.title,
    title: order.title,
    diamonds: order.diamonds,
    amount: order.amount,
    amountCents: order.amountCents,
    status: order.status,
    paidAt: order.paidAt,
    closedAt: order.closedAt,
    refundedAt: order.refundedAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
}

function copyOrderNo(item: RechargeRecord) {
  uni.setClipboardData({
    data: item.orderNo || String(item.id),
    success: () => uni.showToast({ title: '订单号已复制', icon: 'success' })
  });
}

function goOrder(item: RechargeRecord) {
  uni.navigateTo({ url: `/pages/orders/index?orderId=${encodeURIComponent(String(item.id))}` });
}

function statusTabForOrder(status: string): string {
  if (status === 'pending' || status === 'paid') {
    return status;
  }
  if (['closed', 'refunded', 'refund_pending', 'refund_failed'].includes(status)) {
    return 'abnormal';
  }

  return 'all';
}
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 32rpx;
}

.tab {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 64rpx;
  border-radius: 16rpx;
  background: #ffffff;
  color: $text-muted;
  font-size: 24rpx;
}

.tab--active {
  border: 2rpx solid $brand-primary;
  color: $brand-primary;
}

.recharge-record-card {
  border: 2rpx solid rgba(108, 92, 231, 0.08);
}

.value-small {
  display: block;
  margin-top: 16rpx;
  font-size: 28rpx;
  line-height: 40rpx;
  color: $brand-success;
  font-weight: 700;
}

.record-meta {
  margin-top: 16rpx;
}

.sync-notice {
  margin-top: 32rpx;
}

.record-detail {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-top: 16rpx;
  padding: 20rpx;
  border-radius: 20rpx;
  background: rgba(108, 92, 231, 0.08);
}

.record-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 24rpx;
}
</style>
