<template>
  <view class="static-tab-bar">
    <view
      v-for="item in tabs"
      :key="item.key"
      class="static-tab-bar__item"
      :class="{
        'static-tab-bar__item--active': item.key === active,
        'static-tab-bar__item--center': item.key === 'create'
      }"
    >
      <view class="static-tab-bar__icon">{{ item.icon }}</view>
      <text class="static-tab-bar__label">{{ item.label }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    active?: string;
  }>(),
  {
    active: 'home'
  }
);

const tabs = [
  { key: 'home', label: '首页', icon: '⌂' },
  { key: 'category', label: '分类', icon: '▣' },
  { key: 'create', label: '创作', icon: '+' },
  { key: 'tasks', label: '任务', icon: '□' },
  { key: 'profile', label: '我的', icon: '◌' }
];
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.static-tab-bar {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 86rpx;
  padding: 10rpx 10rpx 12rpx;
  border-top: 2rpx solid rgba(108, 92, 231, 0.06);
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.static-tab-bar__item {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  min-width: 0;
  color: $text-muted;
}

.static-tab-bar__item--active {
  color: $brand-primary;
}

.static-tab-bar__item--center {
  transform: translateY(-14rpx);
}

.static-tab-bar__item--center .static-tab-bar__icon {
  width: 54rpx;
  height: 54rpx;
  border-radius: 24rpx;
  background: $brand-gradient;
  color: #ffffff;
  font-size: 32rpx;
  line-height: 54rpx;
  box-shadow: $shadow-soft;
}

.static-tab-bar__icon {
  width: 36rpx;
  height: 36rpx;
  border-radius: 16rpx;
  font-size: 24rpx;
  line-height: 36rpx;
  text-align: center;
}

.static-tab-bar__label {
  font-size: 18rpx;
  line-height: 24rpx;
}
</style>
