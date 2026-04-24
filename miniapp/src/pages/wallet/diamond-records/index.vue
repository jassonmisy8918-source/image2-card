<template>
  <view class="page">
    <text class="section-title">Diamond Ledgers</text>
    <view v-if="items.length" class="stack">
      <view v-for="item in items" :key="item.id" class="card">
        <view class="row-between">
          <text class="title-sm">{{ item.title || item.source || '-' }}</text>
          <text class="value-text">{{ item.change ?? item.amount ?? 0 }}</text>
        </view>
        <text class="meta-text">After: {{ item.balanceAfter ?? item.balance_after ?? '-' }}</text>
      </view>
    </view>
    <EmptyState v-else text="No diamond ledger records." />
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { fetchDiamondLedgers } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { DiamondLedgerItem } from '@/types';

const items = ref<DiamondLedgerItem[]>([]);

onMounted(async () => {
  try {
    const result = await fetchDiamondLedgers();
    items.value = result.items ?? result.data ?? [];
  } catch {
    items.value = [];
  }
});
</script>
