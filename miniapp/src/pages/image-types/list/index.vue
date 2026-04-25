<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">图片模板</text>
      <text class="page-subtitle">选择模板后上传原图，快速生成专属图片。</text>
    </view>

    <view class="section">
      <text class="section-title">可用模板</text>
      <text class="section-subtitle">价格和生成规则以后端返回为准。</text>
      <view v-if="loading" class="card">
        <text class="meta-text">模板加载中...</text>
      </view>
      <view v-else-if="types.length" class="stack">
        <view v-for="item in types" :key="item.id" class="card" @tap="openDetail(item.id)">
          <view class="row-between">
            <text class="title-sm">{{ item.name }}</text>
            <text class="chip">💎 {{ item.priceDiamonds ?? 0 }}</text>
          </view>
          <text class="meta-text">{{ item.summary || item.description || '暂无模板说明' }}</text>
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
  const categoryId = typeof query?.categoryId === 'string' ? query.categoryId : undefined;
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
  uni.navigateTo({ url: `/pages/image-types/detail/index?id=${id}` });
}
</script>
