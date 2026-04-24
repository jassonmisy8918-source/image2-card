<template>
  <view class="page">
    <view class="section">
      <text class="section-title">Image Types</text>
      <text class="section-subtitle">Select a prompt template and price before generation.</text>
      <view v-if="types.length" class="stack">
        <view v-for="item in types" :key="item.id" class="card" @tap="openDetail(item.id)">
          <view class="row-between">
            <text class="title-sm">{{ item.name }}</text>
            <text class="chip">{{ item.priceDiamonds ?? item.price_diamonds ?? 0 }} diamonds</text>
          </view>
          <text class="meta-text">{{ item.summary || item.description }}</text>
        </view>
      </view>
      <EmptyState v-else text="No image types loaded yet." />
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchImageTypes } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { ImageType } from '@/types';

const types = ref<ImageType[]>([]);

onLoad(async (query) => {
  const categoryId = typeof query?.categoryId === 'string' ? query.categoryId : undefined;
  try {
    const result = await fetchImageTypes(categoryId);
    types.value = result.items ?? result.data ?? [];
  } catch {
    types.value = [];
  }
});

function openDetail(id: string) {
  uni.navigateTo({ url: `/pages/image-types/detail/index?id=${id}` });
}
</script>
