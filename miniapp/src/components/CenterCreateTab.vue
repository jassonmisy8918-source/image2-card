<template>
  <view v-if="visible" class="center-create-tab" @tap="openCreate">
    <text class="center-create-tab__icon">+</text>
    <text class="center-create-tab__text">{{ centerLabel }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';

import { useConfigStore } from '@/stores';

const configStore = useConfigStore();
const visible = computed(() => configStore.config.features?.show_center_create_tab !== false);
const centerLabel = computed(() => {
  const title = configStore.config.create?.title?.trim();
  return title ? title.replace(/^开始/, '') || '创作' : '创作';
});

onMounted(() => {
  void configStore.loadConfig();
});

function openCreate() {
  uni.switchTab({ url: '/pages/generate/upload/index' });
}
</script>

<style scoped lang="scss">
@import '../../uni.scss';

.center-create-tab {
  position: fixed;
  right: 0;
  bottom: 16rpx;
  left: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  width: 160rpx;
  height: 88rpx;
  margin: 0 auto;
  border-radius: 24rpx;
  background: $brand-gradient;
  color: #ffffff;
  box-shadow: $shadow-soft;
}

.center-create-tab__icon {
  font-size: 36rpx;
  line-height: 40rpx;
  font-weight: 600;
}

.center-create-tab__text {
  font-size: 24rpx;
  line-height: 36rpx;
  font-weight: 600;
}
</style>
