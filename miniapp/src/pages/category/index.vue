<template>
  <view class="category-page">
    <view class="sidebar">
      <view
        v-for="item in visibleCategories"
        :key="item.id"
        :class="[
          'sidebar-item',
          {
            'sidebar-item--active': String(item.id) === selectedCategoryId,
            'sidebar-item--child': item.depth > 0
          }
        ]"
        @tap="selectCategory(String(item.id))"
      >
        <text>{{ item.name }}</text>
      </view>
      <EmptyState v-if="!visibleCategories.length" text="暂无分类" />
    </view>

    <view class="template-content">
      <view class="row-between template-heading">
        <text class="section-title">{{ selectedCategoryName }}</text>
        <text class="meta-text">{{ types.length }} 个模板</text>
      </view>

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
      <EmptyState v-else text="该分类暂无模板" />
    </view>
    <CenterCreateTab />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';

import { fetchCategoryTree, fetchImageTypes } from '@/api';
import CenterCreateTab from '@/components/CenterCreateTab.vue';
import EmptyState from '@/components/EmptyState.vue';
import type { ImageCategory, ImageType } from '@/types';

type CategoryOption = ImageCategory & { depth: number };

const categories = ref<ImageCategory[]>([]);
const types = ref<ImageType[]>([]);
const selectedCategoryId = ref('');
const loading = ref(false);

const visibleCategories = computed(() => flattenCategories(categories.value));
const selectedCategoryName = computed(() => {
  return visibleCategories.value.find((item) => String(item.id) === selectedCategoryId.value)?.name ?? '分类';
});

onMounted(async () => {
  uni.$on('selectCategory', handleExternalCategorySelect);
  await loadCategories();
});

onShow(() => {
  const pendingCategoryId = uni.getStorageSync('selectedCategoryId');
  if (typeof pendingCategoryId === 'string' && pendingCategoryId && pendingCategoryId !== selectedCategoryId.value) {
    uni.removeStorageSync('selectedCategoryId');
    selectCategory(pendingCategoryId);
  }
});

onUnmounted(() => {
  uni.$off('selectCategory', handleExternalCategorySelect);
});

async function loadCategories() {
  try {
    const result = await fetchCategoryTree();
    categories.value = result.items ?? [];
    const options = flattenCategories(categories.value);
    const pendingCategoryId = uni.getStorageSync('selectedCategoryId');
    const pendingId = typeof pendingCategoryId === 'string' ? pendingCategoryId : '';
    selectedCategoryId.value =
      pendingId && options.some((item) => String(item.id) === pendingId) ? pendingId : options[0] ? String(options[0].id) : '';
    uni.removeStorageSync('selectedCategoryId');
    await loadTypes();
  } catch {
    categories.value = [];
    types.value = [];
  }
}

async function loadTypes() {
  if (!selectedCategoryId.value) {
    types.value = [];
    return;
  }

  loading.value = true;
  try {
    const result = await fetchImageTypes(selectedCategoryId.value);
    types.value = result.items;
  } catch {
    types.value = [];
  } finally {
    loading.value = false;
  }
}

function selectCategory(categoryId: string) {
  if (!categoryId) {
    return;
  }

  selectedCategoryId.value = categoryId;
  void loadTypes();
}

function handleExternalCategorySelect(categoryId: unknown) {
  if (typeof categoryId === 'string') {
    selectCategory(categoryId);
  }
}

function openDetail(id: string) {
  if (!id) {
    uni.showToast({ title: '暂无可用模板', icon: 'none' });
    return;
  }

  uni.navigateTo({ url: `/pages/image-types/detail/index?id=${id}` });
}

function flattenCategories(items: ImageCategory[], depth = 0): CategoryOption[] {
  return items.flatMap((item) => [
    { ...item, depth },
    ...flattenCategories(item.children ?? [], depth + 1)
  ]);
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
@import '../../../uni.scss';

.category-page {
  display: flex;
  min-height: 100vh;
  padding-bottom: 112rpx;
  background: $bg-page;
}

.sidebar {
  width: 176rpx;
  min-height: 100vh;
  padding: 24rpx 0;
  background: #ffffff;
}

.sidebar-item {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 96rpx;
  padding: 0 24rpx;
  color: $text-body;
  font-size: 26rpx;
}

.sidebar-item--child {
  padding-left: 40rpx;
  font-size: 24rpx;
}

.sidebar-item--active {
  color: $brand-primary;
  font-weight: 500;
  background: rgba(108, 92, 231, 0.08);
}

.sidebar-item--active::before {
  position: absolute;
  top: 24rpx;
  bottom: 24rpx;
  left: 0;
  width: 8rpx;
  border-radius: 0 16rpx 16rpx 0;
  background: $brand-primary;
  content: '';
}

.template-content {
  flex: 1;
  min-width: 0;
  padding: 24rpx;
}

.template-heading {
  margin-bottom: 24rpx;
}

.template-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  color: $brand-primary;
  font-size: 28rpx;
  font-weight: 600;
}

.template-image {
  width: 100%;
  height: 100%;
}
</style>
