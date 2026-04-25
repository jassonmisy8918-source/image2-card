<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ detail?.name || '模板详情' }}</text>
      <text class="page-subtitle">{{ detail?.summary || detail?.description || '查看模板价格、标签和生成说明。' }}</text>
    </view>

    <view class="section card stack">
      <view class="detail-cover">{{ detail?.name?.slice(0, 2) || 'AI' }}</view>
      <view class="row-between">
        <text class="title-sm">生成价格</text>
        <text class="price-text">💎 {{ detail?.priceDiamonds ?? 0 }}</text>
      </view>
      <text class="meta-text">{{ detail?.description || '后端暂未返回详细说明，页面保留模板详情骨架。' }}</text>
      <view v-if="tags.length" class="chip-row">
        <text v-for="tag in tags" :key="tag" class="chip">{{ tag }}</text>
      </view>
      <button class="primary-button" @tap="startGenerate">使用此模板创作</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchImageType } from '@/api';
import { CREATE_CONTEXT_KEY } from '@/constants/storage';
import type { ImageType } from '@/types';

const detail = ref<ImageType | null>(null);
const imageTypeId = ref('');
const tags = computed(() => detail.value?.tags ?? []);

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
  if (!imageTypeId.value) {
    uni.showToast({ title: '暂无可用模板', icon: 'none' });
    return;
  }

  uni.setStorageSync(CREATE_CONTEXT_KEY, { imageTypeId: imageTypeId.value });
  uni.switchTab({ url: '/pages/generate/upload/index' });
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.detail-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 360rpx;
  border-radius: 32rpx;
  background: linear-gradient(135deg, #edebff 0%, #a29bfe 100%);
  color: $brand-primary;
  font-size: 48rpx;
  font-weight: 700;
}
</style>
