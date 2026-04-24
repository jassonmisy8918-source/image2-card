<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">Create AI Images</text>
      <text class="page-subtitle">Pick a category, upload a photo, and spend diamonds to generate.</text>
    </view>

    <view class="section">
      <view class="row-between">
        <text class="section-title">Categories</text>
        <button class="secondary-button compact-button" @tap="goBalance">Balance</button>
      </view>
      <view v-if="categories.length" class="grid-2">
        <view v-for="item in categories" :key="item.id" class="card" @tap="openCategory(item.id)">
          <text class="title-sm">{{ item.name }}</text>
          <text class="meta-text">{{ item.summary || 'Image generation category' }}</text>
          <text class="chip">{{ item.typeCount ?? item.type_count ?? 0 }} types</text>
        </view>
      </view>
      <EmptyState v-else text="No categories loaded yet." />
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { fetchCategoryTree } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { ImageCategory } from '@/types';

const categories = ref<ImageCategory[]>([]);

onMounted(async () => {
  try {
    const result = await fetchCategoryTree();
    categories.value = result.items ?? [];
  } catch {
    categories.value = [];
  }
});

function openCategory(categoryId: string) {
  uni.navigateTo({ url: `/pages/image-types/list/index?categoryId=${categoryId}` });
}

function goBalance() {
  uni.navigateTo({ url: '/pages/wallet/balance/index' });
}
</script>
