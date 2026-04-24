<template>
  <view class="page">
    <text class="section-title">Orders</text>
    <view v-if="items.length" class="stack">
      <view v-for="item in items" :key="item.id" class="card">
        <view class="row-between">
          <text class="title-sm">{{ item.title || item.packageName || item.package_name || 'Order' }}</text>
          <text class="status-pill status-pill--warning">{{ item.status }}</text>
        </view>
        <text class="meta-text">{{ item.createdAt ?? item.created_at ?? '-' }}</text>
      </view>
    </view>
    <EmptyState v-else text="No orders yet." />
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { fetchOrders } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { OrderRecord } from '@/types';

const items = ref<OrderRecord[]>([]);

onMounted(async () => {
  const result = await fetchOrders();
  items.value = result.items;
});
</script>
