<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ configStore.config.records.wallet_title }}</text>
      <text class="page-subtitle">{{ configStore.config.records.wallet_subtitle }}</text>
    </view>

    <view class="tabs">
      <view v-for="tab in tabs" :key="tab.value" :class="['tab', { 'tab--active': activeTab === tab.value }]" @tap="activeTab = tab.value">
        {{ tab.label }}
      </view>
    </view>

    <view class="filter-card">
      <view class="filter-row">
        <view
          v-for="source in sourceFilters"
          :key="source.value"
          :class="['filter-chip', { 'filter-chip--active': activeSource === source.value }]"
          @tap="activeSource = source.value"
        >
          {{ source.label }}
        </view>
      </view>
      <view class="row-between filter-meta">
        <text class="meta-text">{{ filterSummary }}</text>
        <text v-if="hasActiveFilters" class="filter-reset" @tap="resetFilters">重置筛选</text>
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
      <view v-for="item in filteredItems" :key="item.id" class="card">
        <view class="row-between">
          <text class="title-sm">{{ item.title || sourceText(item.source) }}</text>
          <text :class="['ledger-amount', amountValue(item) >= 0 ? 'ledger-amount--plus' : 'ledger-amount--minus']">
            {{ amountValue(item) >= 0 ? '+' : '' }}{{ amountValue(item) }}
          </text>
        </view>
        <view class="row-between ledger-meta">
          <text class="meta-text">余额 {{ item.balanceAfter ?? '-' }}</text>
          <text class="meta-text">{{ item.createdAt ?? '-' }}</text>
        </view>
        <view class="ledger-source">
          <view class="ledger-source__text">
            <text class="meta-text">来源：{{ sourceText(item.source) }}</text>
            <text class="meta-text">流水编号：{{ item.id }}</text>
          </view>
          <button class="secondary-button compact-button" @tap="copyLedgerSource(item)">复制来源</button>
        </view>
      </view>
    </view>
    <view v-else class="section stack">
      <EmptyState :text="emptyText" />
      <button v-if="hasActiveFilters" class="secondary-button" @tap="resetFilters">查看全部流水</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { fetchDiamondLedgers } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { DiamondLedgerItem } from '@/types';

const configStore = useConfigStore();
const items = ref<DiamondLedgerItem[]>([]);
const loading = ref(true);
const errorText = ref('');
const activeTab = ref('all');
const activeSource = ref('all');
const tabs = [
  { label: '全部', value: 'all' },
  { label: '收入', value: 'income' },
  { label: '支出', value: 'expense' }
];
const sourceFilters = [
  { label: '全部来源', value: 'all' },
  { label: '生成', value: 'generation' },
  { label: '充值', value: 'recharge' },
  { label: '奖励', value: 'reward' },
  { label: '退款', value: 'refund' }
] as const;
const filteredItems = computed(() => {
  return items.value.filter((item) => matchesDirection(item) && matchesSource(item));
});
const hasActiveFilters = computed(() => activeTab.value !== 'all' || activeSource.value !== 'all');
const filterSummary = computed(() => {
  const total = items.value.length;
  const count = filteredItems.value.length;

  if (!hasActiveFilters.value) {
    return total ? `共 ${total} 条钻石流水` : '暂无钻石流水';
  }

  return `已筛选 ${count}/${total} 条流水`;
});
const emptyText = computed(() => (hasActiveFilters.value ? '当前筛选下暂无流水' : configStore.config.records.empty_text));

onMounted(() => {
  void configStore.loadConfig();
  void loadItems();
});

async function loadItems() {
  loading.value = true;
  errorText.value = '';
  try {
    const result = await fetchDiamondLedgers();
    items.value = result.items;
  } catch (error) {
    items.value = [];
    errorText.value = error instanceof Error ? error.message : '钻石流水加载失败';
  } finally {
    loading.value = false;
  }
}

function amountValue(item: DiamondLedgerItem): number {
  return Number(item.change ?? item.amount ?? 0);
}

function matchesDirection(item: DiamondLedgerItem): boolean {
  if (activeTab.value === 'income') {
    return amountValue(item) >= 0;
  }
  if (activeTab.value === 'expense') {
    return amountValue(item) < 0;
  }

  return true;
}

function matchesSource(item: DiamondLedgerItem): boolean {
  return activeSource.value === 'all' || item.source === activeSource.value;
}

function resetFilters() {
  activeTab.value = 'all';
  activeSource.value = 'all';
}

function copyLedgerSource(item: DiamondLedgerItem) {
  const content = [
    `来源：${sourceText(item.source)}`,
    `变动：${amountValue(item) >= 0 ? '+' : ''}${amountValue(item)}`,
    `余额：${item.balanceAfter ?? '-'}`,
    `时间：${item.createdAt ?? '-'}`,
    `流水编号：${item.id}`
  ].join('\n');

  uni.setClipboardData({
    data: content,
    success: () => {
      uni.showToast({ title: '流水来源已复制', icon: 'success' });
    },
    fail: () => {
      uni.showToast({ title: '复制失败，请稍后再试', icon: 'none' });
    }
  });
}

function sourceText(source?: DiamondLedgerItem['source']): string {
  const map: Record<string, string> = {
    generation: '生成图片',
    recharge: '充值到账',
    reward: '奖励发放',
    refund: '退款退回'
  };

  return source ? map[source] ?? source : '钻石变动';
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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

.filter-card {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 24rpx;
  padding: 24rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.filter-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12rpx;
}

.filter-chip {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 56rpx;
  border-radius: 16rpx;
  background: #f1f3f8;
  color: $text-muted;
  font-size: 24rpx;
}

.filter-chip--active {
  background: rgba(108, 92, 231, 0.12);
  color: $brand-primary;
  font-weight: 600;
}

.filter-meta {
  min-height: 36rpx;
}

.filter-reset {
  color: $brand-primary;
  font-size: 24rpx;
  line-height: 36rpx;
}

.ledger-amount {
  font-size: 36rpx;
  line-height: 48rpx;
  font-weight: 700;
}

.ledger-amount--plus {
  color: $brand-success;
}

.ledger-amount--minus {
  color: $brand-danger;
}

.ledger-meta {
  margin-top: 16rpx;
}

.ledger-source {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 2rpx solid $border-color;
}

.ledger-source__text {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 4rpx;
}
</style>
