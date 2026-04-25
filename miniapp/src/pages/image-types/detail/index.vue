<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ detail?.name || '模板详情' }}</text>
      <text class="page-subtitle">{{ detail?.summary || detail?.description || '查看模板价格、分类和生成说明。' }}</text>
    </view>

    <view v-if="loading" class="section card">
      <text class="meta-text">模板详情加载中...</text>
    </view>
    <EmptyState v-else-if="errorText" :text="errorText" />
    <view v-else-if="detail" class="section card stack">
      <view class="detail-cover">
        <image v-if="previewUrl(detail)" class="detail-image" :src="previewUrl(detail)" mode="aspectFill" />
        <text v-else>{{ templateInitials(detail) }}</text>
      </view>

      <view class="row-between">
        <text class="title-sm">生成价格</text>
        <text class="price-text">{{ priceLabel(detail) }}</text>
      </view>
      <view v-if="categoryName" class="row-between">
        <text class="meta-text">所属分类</text>
        <text class="chip">{{ categoryName }}</text>
      </view>

      <text class="meta-text">{{ detail.description || '后端暂未返回详细说明，页面保留模板详情结构。' }}</text>

      <view v-if="tags.length" class="chip-row">
        <text v-for="tag in tags" :key="tag" class="chip">{{ tag }}</text>
      </view>

      <view v-if="outputHints.length" class="output-panel">
        <text class="field-label">生成规则</text>
        <text v-for="hint in outputHints" :key="hint" class="meta-text">{{ hint }}</text>
      </view>

      <button class="primary-button" @tap="startGenerate">使用此模板创作</button>
    </view>
    <EmptyState v-else text="暂无模板详情" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchImageType } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { CREATE_CONTEXT_KEY } from '@/constants/storage';
import type { ImageType } from '@/types';

const detail = ref<ImageType | null>(null);
const imageTypeId = ref('');
const loading = ref(true);
const errorText = ref('');
const tags = computed(() => detail.value?.tags ?? []);
const categoryName = computed(() => detail.value?.category?.name ?? '');
const outputHints = computed(() => formatOutputParams(detail.value?.outputParams));

onLoad(async (query) => {
  imageTypeId.value = typeof query?.id === 'string' ? query.id : '';
  if (!imageTypeId.value) {
    loading.value = false;
    errorText.value = '缺少模板 ID，请返回列表重新选择。';
    return;
  }

  try {
    detail.value = await fetchImageType(imageTypeId.value);
  } catch {
    detail.value = null;
    errorText.value = '模板详情加载失败，请稍后重试。';
  } finally {
    loading.value = false;
  }
});

function startGenerate() {
  const selectedId = detail.value?.id || imageTypeId.value;
  if (!selectedId) {
    uni.showToast({ title: '暂无可用模板', icon: 'none' });
    return;
  }

  uni.setStorageSync(CREATE_CONTEXT_KEY, {
    imageTypeId: selectedId,
    imageTypeName: detail.value?.name,
    priceDiamonds: detail.value?.priceDiamonds
  });
  uni.switchTab({ url: '/pages/generate/upload/index' });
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

function formatOutputParams(params: unknown): string[] {
  if (!params) {
    return [];
  }

  if (Array.isArray(params)) {
    return params.slice(0, 4).map((item, index) => `规则 ${index + 1}: ${formatParamValue(item)}`);
  }

  if (typeof params === 'object') {
    return Object.entries(params as Record<string, unknown>)
      .slice(0, 4)
      .map(([key, value]) => `${key}: ${formatParamValue(value)}`);
  }

  return [`规则: ${String(params)}`];
}

function formatParamValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(formatParamValue).join(' / ');
  }

  if (value && typeof value === 'object') {
    return JSON.stringify(value);
  }

  return String(value);
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.detail-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 360rpx;
  overflow: hidden;
  border-radius: 32rpx;
  background: linear-gradient(135deg, #edebff 0%, #a29bfe 100%);
  color: $brand-primary;
  font-size: 48rpx;
  font-weight: 700;
}

.detail-image {
  width: 100%;
  height: 360rpx;
}

.output-panel {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  padding: 24rpx;
  border-radius: 24rpx;
  background: rgba(108, 92, 231, 0.08);
}
</style>
