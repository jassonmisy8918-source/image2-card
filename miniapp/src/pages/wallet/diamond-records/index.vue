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
      </view>
    </view>
    <EmptyState v-else :text="configStore.config.records.empty_text" />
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
const tabs = [
  { label: '全部', value: 'all' },
  { label: '收入', value: 'income' },
  { label: '支出', value: 'expense' }
];
const filteredItems = computed(() => {
  if (activeTab.value === 'income') {
    return items.value.filter((item) => amountValue(item) >= 0);
  }
  if (activeTab.value === 'expense') {
    return items.value.filter((item) => amountValue(item) < 0);
  }
  return items.value;
});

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
</style>
