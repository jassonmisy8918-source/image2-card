<template>
  <view class="page">
    <view class="card stack">
      <text class="title-sm">{{ detail?.name || 'Image Type' }}</text>
      <text class="meta-text">{{ detail?.description || 'Prompt and generation details will appear here.' }}</text>
      <text class="value-text">{{ detail?.priceDiamonds ?? detail?.price_diamonds ?? 0 }} diamonds</text>
      <button class="primary-button" @tap="startGenerate">Generate with this type</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchImageType } from '@/api';
import type { ImageType } from '@/types';

const detail = ref<ImageType | null>(null);
const imageTypeId = ref('');

onLoad(async (query) => {
  imageTypeId.value = typeof query?.id === 'string' ? query.id : '';
  if (!imageTypeId.value) {
    return;
  }

  try {
    detail.value = await fetchImageType(imageTypeId.value);
  } catch {
    detail.value = null;
  }
});

function startGenerate() {
  uni.navigateTo({ url: `/pages/generate/upload/index?imageTypeId=${imageTypeId.value}` });
}
</script>
