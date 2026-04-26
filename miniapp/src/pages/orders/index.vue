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

    <view class="tabs">
      <view
        v-for="filter in statusFilters"
        :key="filter.value"
        :class="['tab', { 'tab--active': activeStatus === filter.value }]"
        @tap="activeStatus = filter.value"
      >
        {{ filter.label }}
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
      <view v-for="item in filteredItems" :key="item.id" class="card order-card" @tap="toggleExpanded(item.id)">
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
        <view class="order-actions">
          <button
            v-if="canSync(item)"
            class="secondary-button compact-button"
            :loading="syncingOrderId === String(item.id)"
            :disabled="Boolean(syncingOrderId)"
            @tap.stop="syncOrder(item)"
          >
            同步状态
          </button>
          <button class="secondary-button compact-button" @tap.stop="copyOrderNo(item)">复制订单号</button>
          <button v-if="item.status === 'paid'" class="secondary-button compact-button" @tap.stop="goRechargeRecords">充值记录</button>
        </view>
        <view v-if="expandedOrderId === String(item.id)" class="order-detail">
          <text class="meta-text">预支付 ID：{{ item.prepayId || '-' }}</text>
          <text class="meta-text">微信交易号：{{ item.transactionId || '-' }}</text>
          <text class="meta-text">退款状态：{{ item.refundStatus || '-' }}</text>
          <text class="meta-text">退款原因：{{ item.refundReason || '-' }}</text>
          <text class="meta-text">支付时间：{{ item.paidAt || '-' }}</text>
          <text class="meta-text">关闭时间：{{ item.closedAt || '-' }}</text>
          <text class="meta-text">退款发起：{{ item.refundRequestedAt || '-' }}</text>
          <text class="meta-text">退款完成：{{ item.refundedAt || '-' }}</text>
          <text class="meta-text">更新时间：{{ item.updatedAt || '-' }}</text>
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
import { computed, onMounted, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchOrder, fetchOrders, syncRechargeOrder } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { OrderRecord } from '@/types';

const configStore = useConfigStore();
const items = ref<OrderRecord[]>([]);
const loading = ref(true);
const errorText = ref('');
const syncNotice = ref('');
const syncingOrderId = ref('');
const expandedOrderId = ref('');
const selectedOrderId = ref('');
const activeStatus = ref('all');
const statusFilters = [
  { label: '全部', value: 'all' },
  { label: '待支付', value: 'pending' },
  { label: '已支付', value: 'paid' },
  { label: '退款', value: 'refund' }
];
const filteredItems = computed(() => {
  if (activeStatus.value === 'pending') {
    return items.value.filter((item) => item.status === 'pending');
  }
  if (activeStatus.value === 'paid') {
    return items.value.filter((item) => item.status === 'paid');
  }
  if (activeStatus.value === 'refund') {
    return items.value.filter((item) => ['refund_pending', 'refund_failed', 'refunded'].includes(item.status));
  }

  return items.value;
});

onLoad((query) => {
  selectedOrderId.value = typeof query?.orderId === 'string' ? query.orderId : '';
  if (selectedOrderId.value) {
    expandedOrderId.value = selectedOrderId.value;
    activeStatus.value = 'all';
  }
  if (query?.fromPayment === 'failed') {
    syncNotice.value = '支付未完成，正在展示后端订单同步状态';
    activeStatus.value = 'pending';
  } else if (query?.fromPayment === 'pending') {
    syncNotice.value = '订单已创建，等待后端支付参数和订单状态同步';
    activeStatus.value = 'pending';
  } else if (query?.fromPayment === 'success') {
    syncNotice.value = '支付成功，正在展示后端同步后的订单状态';
    activeStatus.value = 'paid';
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
    await ensureSelectedOrderLoaded();
  } catch (error) {
    items.value = [];
    errorText.value = error instanceof Error ? error.message : '订单加载失败';
  } finally {
    loading.value = false;
  }
}

async function ensureSelectedOrderLoaded() {
  if (!selectedOrderId.value) {
    return;
  }

  const exists = items.value.some((item) => String(item.id) === selectedOrderId.value);
  if (exists) {
    expandedOrderId.value = selectedOrderId.value;
    return;
  }

  const result = await fetchOrder(selectedOrderId.value);
  items.value.unshift(result.order);
  expandedOrderId.value = String(result.order.id);
}

function statusText(status: string): string {
  const map: Record<string, string> = {
    pending: '待支付',
    paid: '已支付',
    closed: '已关闭',
    refunded: '已退款',
    refund_pending: '退款中',
    refund_failed: '退款异常'
  };

  return map[status] ?? status;
}

function statusClass(status: string): string {
  if (status === 'paid') {
    return 'status-pill--success';
  }

  if (['pending', 'refund_pending'].includes(status)) {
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

function goRechargeRecords() {
  uni.navigateTo({ url: '/pages/recharge-records/index' });
}

function canSync(item: OrderRecord): boolean {
  return item.status === 'pending';
}

function replaceOrder(updated: OrderRecord) {
  const index = items.value.findIndex((item) => String(item.id) === String(updated.id));
  if (index >= 0) {
    items.value.splice(index, 1, updated);
    return;
  }

  items.value.unshift(updated);
}

async function syncOrder(item: OrderRecord) {
  if (!canSync(item) || syncingOrderId.value) {
    return;
  }

  syncingOrderId.value = String(item.id);
  try {
    const result = await syncRechargeOrder(item.id);
    replaceOrder(result.order);
    activeStatus.value = statusFilterForOrder(result.order.status);
    syncNotice.value = `订单 ${result.order.orderNo ?? result.order.id} 已同步为：${statusText(result.order.status)}`;
    uni.showToast({ title: '订单已同步', icon: 'success' });
  } catch (error) {
    syncNotice.value = error instanceof Error ? error.message : '订单同步失败，请稍后重试';
    uni.showToast({ title: '同步失败', icon: 'none' });
  } finally {
    syncingOrderId.value = '';
  }
}

function copyOrderNo(item: OrderRecord) {
  const orderNo = item.orderNo || String(item.id);
  uni.setClipboardData({
    data: orderNo,
    success: () => uni.showToast({ title: '订单号已复制', icon: 'success' })
  });
}

function toggleExpanded(orderId: string | number) {
  const nextId = String(orderId);
  expandedOrderId.value = expandedOrderId.value === nextId ? '' : nextId;
}

function statusFilterForOrder(status: string): string {
  if (status === 'pending' || status === 'paid') {
    return status;
  }
  if (['refund_pending', 'refund_failed', 'refunded'].includes(status)) {
    return 'refund';
  }

  return 'all';
}
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14rpx;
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

.order-card {
  border: 2rpx solid rgba(108, 92, 231, 0.08);
}

.order-meta {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-top: 16rpx;
}

.order-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 24rpx;
}

.order-detail {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-top: 24rpx;
  padding: 24rpx;
  border-radius: 24rpx;
  background: rgba(108, 92, 231, 0.08);
}

.sync-notice {
  margin-top: 32rpx;
}
</style>
