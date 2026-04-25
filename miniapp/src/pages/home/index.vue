<template>
  <view class="page home-page">
    <view class="home-header">
      <text class="page-title home-title">{{ homeText.title }}</text>
      <button class="balance-pill" @tap="goBalance">💎 {{ balanceText }}</button>
    </view>

    <view class="page-hero home-banner">
      <text class="banner-title">{{ homeText.heroTitle }}</text>
      <text class="page-subtitle">{{ homeText.heroSubtitle }}</text>
      <button class="banner-button" @tap="goCreate">{{ homeText.heroCta }}</button>
    </view>

    <view class="section">
      <view class="row-between">
        <text class="section-title">{{ homeText.categoryTitle }}</text>
        <button class="secondary-button compact-button" @tap="goCategory">{{ homeText.categoryAllText }}</button>
      </view>
      <scroll-view v-if="categories.length" scroll-x class="category-scroll">
        <view class="category-row">
          <view v-for="item in categories" :key="item.id" class="category-entry" @tap="openCategory(item.id)">
            <view class="badge">{{ categoryIcon(item) }}</view>
            <text class="category-name">{{ item.name }}</text>
          </view>
        </view>
      </scroll-view>
      <EmptyState v-else text="暂无分类" />
    </view>

    <view class="section">
      <text class="section-title">{{ homeText.hotTitle }}</text>
      <view v-if="hotTypes.length" class="grid-2">
        <view v-for="item in hotTypes" :key="item.id" class="template-card" @tap="openDetail(item.id)">
          <view class="template-preview">
            <text>{{ item.name.slice(0, 2) }}</text>
          </view>
          <view class="template-body">
            <text class="template-title">{{ item.name }}</text>
            <text class="price-text">💎 {{ priceOf(item) }}</text>
          </view>
        </view>
      </view>
      <EmptyState v-else text="暂无热门模板" />
    </view>

    <view class="section latest-section">
      <text class="section-title">{{ homeText.latestTitle }}</text>
      <scroll-view v-if="latestTypes.length" scroll-x class="latest-scroll">
        <view class="latest-row">
          <view v-for="item in latestTypes" :key="item.id" class="latest-card" @tap="openDetail(item.id)">
            <view class="latest-cover">
              <text>{{ item.name.slice(0, 2) }}</text>
            </view>
            <text class="template-title">{{ item.name }}</text>
            <text class="price-text">💎 {{ priceOf(item) }}</text>
          </view>
        </view>
      </scroll-view>
      <EmptyState v-else text="暂无最新模板" />
    </view>
    <CenterCreateTab />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { fetchCategoryTree, fetchImageTypes } from '@/api';
import CenterCreateTab from '@/components/CenterCreateTab.vue';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore, useUserStore } from '@/stores';
import type { ImageCategory, ImageType } from '@/types';

const categories = ref<ImageCategory[]>([]);
const hotTypes = ref<ImageType[]>([]);
const latestTypes = ref<ImageType[]>([]);
const user = useUserStore();
const configStore = useConfigStore();
const diamondUnit = computed(() => configStore.diamondUnit);
const homeText = computed(() => ({
  title: configStore.config.home.title,
  heroTitle: configStore.config.home.hero_title,
  heroSubtitle: configStore.config.home.hero_subtitle,
  heroCta: configStore.config.home.hero_cta,
  categoryTitle: configStore.config.home.category_title,
  categoryAllText: configStore.config.home.category_all_text,
  hotTitle: configStore.config.home.hot_title,
  latestTitle: configStore.config.home.latest_title
}));
const balanceText = computed(() => `${user.balance?.diamonds ?? 0} ${diamondUnit.value}`);

onMounted(async () => {
  void configStore.loadConfig();
  void user.refreshBalance();

  try {
    const [categoryResult, typeResult] = await Promise.all([fetchCategoryTree(), fetchImageTypes()]);
    const allTypes = typeResult.items;
    categories.value = categoryResult.items ?? [];
    hotTypes.value = allTypes.slice(0, 4);
    latestTypes.value = allTypes.slice(-6).reverse();
  } catch {
    categories.value = [];
    hotTypes.value = [];
    latestTypes.value = [];
  }
});

function priceOf(item: ImageType): number {
  return Number(item.priceDiamonds ?? 0);
}

function categoryIcon(item: ImageCategory): string {
  return item.icon || item.name.slice(0, 1);
}

function openCategory(categoryId: string) {
  uni.setStorageSync('selectedCategoryId', String(categoryId));
  uni.switchTab({ url: '/pages/category/index' });
  setTimeout(() => {
    uni.$emit('selectCategory', String(categoryId));
  }, 0);
}

function openDetail(id: string) {
  uni.navigateTo({ url: `/pages/image-types/detail/index?id=${id}` });
}

function goBalance() {
  uni.navigateTo({ url: '/pages/wallet/balance/index' });
}

function goCategory() {
  uni.switchTab({ url: '/pages/category/index' });
}

function goCreate() {
  uni.switchTab({ url: '/pages/generate/upload/index' });
}
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.home-page {
  padding-bottom: 144rpx;
}

.home-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  min-height: 96rpx;
}

.home-title {
  color: $text-title;
}

.balance-pill {
  min-width: 156rpx;
  min-height: 64rpx;
  padding: 0 24rpx;
  border-radius: 32rpx;
  background: #ffffff;
  color: $brand-primary;
  font-size: 24rpx;
  box-shadow: $shadow-soft;
}

.home-banner {
  min-height: 300rpx;
}

.banner-title {
  display: block;
  font-size: 40rpx;
  line-height: 56rpx;
  font-weight: 600;
  color: #ffffff;
}

.banner-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 240rpx;
  min-height: 72rpx;
  margin-top: 36rpx;
  border-radius: 24rpx;
  background: #ffffff;
  color: $brand-primary;
  font-size: 26rpx;
  font-weight: 500;
}

.category-scroll,
.latest-scroll {
  width: 100%;
  white-space: nowrap;
}

.category-row,
.latest-row {
  display: inline-flex;
  gap: 24rpx;
}

.category-entry {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  width: 120rpx;
}

.category-name {
  font-size: 24rpx;
  line-height: 36rpx;
  color: $text-body;
}

.template-preview,
.latest-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  color: $brand-primary;
  font-size: 28rpx;
  font-weight: 600;
}

.latest-section {
  margin-bottom: 80rpx;
}

.latest-card {
  width: 220rpx;
  padding: 20rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.latest-cover {
  width: 180rpx;
  height: 140rpx;
  margin-bottom: 16rpx;
  border-radius: 24rpx;
  background: linear-gradient(135deg, #edebff 0%, #f3edff 100%);
}
</style>
