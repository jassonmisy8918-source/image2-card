<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">图片模板</text>
      <text class="page-subtitle">选择模板后上传原图，快速生成专属图片。</text>
    </view>

    <view class="section">
      <view class="row-between">
        <text class="section-title">可用模板</text>
        <text class="meta-text">{{ types.length }} 个</text>
      </view>
      <text class="section-subtitle">价格和生成规则以后端返回为准。</text>

      <view v-if="loading" class="card">
        <text class="meta-text">模板加载中...</text>
      </view>
      <view v-else-if="types.length" class="grid-2">
        <view v-for="item in types" :key="item.id" class="template-card" @tap="openDetail(item.id)">
          <view class="template-preview">
            <image v-if="previewUrl(item)" class="template-image" :src="previewUrl(item)" mode="aspectFill" />
            <text v-else>{{ templateInitials(item) }}</text>
          </view>
          <view class="template-body">
            <text class="template-title">{{ item.name }}</text>
            <text class="price-text">{{ priceLabel(item) }}</text>
          </view>
        </view>
      </view>
      <EmptyState v-else text="暂无可用模板" />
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
const loading = ref(true);

onLoad(async (query) => {
  const categoryId =
    typeof query?.categoryId === 'string'
      ? query.categoryId
      : typeof query?.category_id === 'string'
        ? query.category_id
        : undefined;

  try {
    const result = await fetchImageTypes(categoryId);
    types.value = result.items;
  } catch {
    types.value = [];
  } finally {
    loading.value = false;
  }
});

function openDetail(id: string) {
  if (!id) {
    uni.showToast({ title: '暂无可用模板', icon: 'none' });
    return;
  }

  uni.navigateTo({ url: `/pages/image-types/detail/index?id=${id}` });
}

function previewUrl(item: ImageType): string {
  return item.exampleImageUrl || '';
}

function templateInitials(item: ImageType): string {
  return item.name.slice(0, 2) || 'AI';
}

function priceLabel(item: ImageType): string {
  const price = Number(item.priceDiamonds ?? 0);
  return price > 0 ? `${price} 钻石` : '免费';
}
</script>

<style scoped lang="scss">
.template-image {
  width: 100%;
  height: 100%;
}
</style>
