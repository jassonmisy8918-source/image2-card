<template>
  <view class="page">
    <text class="section-title">Generation History</text>
    <view v-if="items.length" class="stack">
      <view v-for="item in items" :key="item.id" class="card" @tap="openTask(item.id)">
        <view class="row-between">
          <text class="title-sm">{{ item.imageTypeName ?? item.image_type_name ?? item.imageTypeId ?? item.image_type_id ?? '-' }}</text>
          <text class="status-pill status-pill--success">{{ item.status }}</text>
        </view>
        <text class="meta-text">{{ item.createdAt ?? item.created_at ?? '-' }}</text>
      </view>
    </view>
    <EmptyState v-else text="No generation history yet." />
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { fetchMyGenerations } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { GenerationTask } from '@/types';

const items = ref<GenerationTask[]>([]);

onMounted(async () => {
  try {
    const result = await fetchMyGenerations();
    items.value = result.items ?? result.data ?? [];
  } catch {
    items.value = [];
  }
});

function openTask(id: string) {
  uni.navigateTo({ url: `/pages/generate/status/index?id=${id}` });
}
</script>
