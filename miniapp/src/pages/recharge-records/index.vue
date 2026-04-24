<template>
  <view class="page">
    <text class="section-title">Recharge Records</text>
    <view v-if="items.length" class="stack">
      <view v-for="item in items" :key="item.id" class="card">
        <view class="row-between">
          <text class="title-sm">{{ item.packageName ?? item.package_name ?? item.title ?? 'Recharge' }}</text>
          <text class="value-text">{{ item.diamonds }}</text>
        </view>
        <text class="meta-text">{{ item.createdAt ?? item.created_at ?? '-' }}</text>
      </view>
    </view>
    <EmptyState v-else text="No recharge records." />
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { fetchRechargeRecords } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { RechargeRecord } from '@/types';

const items = ref<RechargeRecord[]>([]);

onMounted(async () => {
  const result = await fetchRechargeRecords();
  items.value = result.items;
});
</script>
