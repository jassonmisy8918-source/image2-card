<template>
  <view class="static-phone-frame">
    <view class="static-phone-frame__status">
      <text>9:41</text>
      <view class="static-phone-frame__signals">
        <view class="static-phone-frame__signal"></view>
        <view class="static-phone-frame__wifi"></view>
        <view class="static-phone-frame__battery"></view>
      </view>
    </view>

    <view class="static-phone-frame__nav">
      <text class="static-phone-frame__back">{{ back ? '‹' : '' }}</text>
      <text class="static-phone-frame__title">{{ title }}</text>
      <text class="static-phone-frame__more">···</text>
    </view>

    <view class="static-phone-frame__body" :class="{ 'static-phone-frame__body--tabs': showTab }">
      <slot />
    </view>

    <StaticTabBar v-if="showTab" :active="activeTab" />
  </view>
</template>

<script setup lang="ts">
import StaticTabBar from './StaticTabBar.vue';

withDefaults(
  defineProps<{
    title: string;
    activeTab?: string;
    showTab?: boolean;
    back?: boolean;
  }>(),
  {
    activeTab: 'home',
    showTab: false,
    back: true
  }
);
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.static-phone-frame {
  position: relative;
  overflow: hidden;
  width: 344rpx;
  height: 744rpx;
  border: 2rpx solid rgba(32, 52, 70, 0.08);
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.static-phone-frame__status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 38rpx;
  padding: 0 22rpx;
  color: $text-title;
  font-size: 18rpx;
  font-weight: 600;
}

.static-phone-frame__signals {
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.static-phone-frame__signal {
  width: 22rpx;
  height: 12rpx;
  border-radius: 8rpx 8rpx 4rpx 4rpx;
  background: $text-title;
}

.static-phone-frame__wifi {
  width: 16rpx;
  height: 16rpx;
  border: 3rpx solid $text-title;
  border-top-color: transparent;
  border-left-color: transparent;
  border-radius: 50%;
  transform: rotate(45deg);
}

.static-phone-frame__battery {
  width: 26rpx;
  height: 12rpx;
  border: 2rpx solid $text-title;
  border-radius: 4rpx;
}

.static-phone-frame__nav {
  display: grid;
  grid-template-columns: 42rpx 1fr 42rpx;
  align-items: center;
  height: 56rpx;
  padding: 0 18rpx;
  color: $text-title;
}

.static-phone-frame__back,
.static-phone-frame__more {
  font-size: 30rpx;
  line-height: 44rpx;
}

.static-phone-frame__more {
  color: $text-body;
  text-align: right;
}

.static-phone-frame__title {
  overflow: hidden;
  font-size: 24rpx;
  font-weight: 600;
  line-height: 36rpx;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.static-phone-frame__body {
  overflow: hidden;
  height: 650rpx;
  padding: 20rpx;
  background: $bg-page;
}

.static-phone-frame__body--tabs {
  height: 564rpx;
  padding-bottom: 16rpx;
}
</style>
