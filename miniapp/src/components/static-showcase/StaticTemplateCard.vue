<template>
  <view class="static-template-card" :class="[`static-template-card--${size}`]">
    <view class="static-template-card__cover" :class="[`static-template-card__cover--${variant}`]">
      <text class="static-template-card__cover-text">{{ coverText }}</text>
    </view>
    <view class="static-template-card__body">
      <view class="static-template-card__title-row">
        <text class="static-template-card__title">{{ title }}</text>
        <text v-if="status" class="static-template-card__status">{{ status }}</text>
      </view>
      <text v-if="subtitle" class="static-template-card__subtitle">{{ subtitle }}</text>
      <text class="static-template-card__price">钻石 {{ price }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    price?: string | number;
    variant?: 'violet' | 'lavender' | 'warm' | 'deep' | 'rose' | 'green';
    coverText?: string;
    size?: 'normal' | 'compact' | 'wide';
    status?: string;
  }>(),
  {
    subtitle: '',
    price: 20,
    variant: 'violet',
    coverText: '示例',
    size: 'normal',
    status: ''
  }
);
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.static-template-card {
  overflow: hidden;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.static-template-card--normal {
  min-height: 214rpx;
}

.static-template-card--compact {
  min-height: 178rpx;
}

.static-template-card--wide {
  display: flex;
  align-items: center;
  min-height: 120rpx;
  padding: 12rpx;
}

.static-template-card__cover {
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  height: 138rpx;
  padding: 12rpx;
  background: linear-gradient(135deg, #edebff 0%, #f3edff 100%);
}

.static-template-card--compact .static-template-card__cover {
  height: 112rpx;
}

.static-template-card--wide .static-template-card__cover {
  flex: 0 0 92rpx;
  width: 92rpx;
  height: 92rpx;
  border-radius: 24rpx;
}

.static-template-card__cover--violet {
  background: linear-gradient(135deg, #6c5ce7 0%, #a29bfe 100%);
}

.static-template-card__cover--lavender {
  background: linear-gradient(135deg, #a29bfe 0%, #edebff 100%);
}

.static-template-card__cover--warm {
  background: linear-gradient(135deg, $brand-warning 0%, #fff7e6 100%);
}

.static-template-card__cover--deep {
  background: linear-gradient(135deg, #333333 0%, #a29bfe 100%);
}

.static-template-card__cover--rose {
  background: linear-gradient(135deg, $brand-danger 0%, #ffd5d5 100%);
}

.static-template-card__cover--green {
  background: linear-gradient(135deg, $brand-success 0%, #bbf7d0 100%);
}

.static-template-card__cover-text {
  color: #ffffff;
  font-size: 22rpx;
  font-weight: 600;
  line-height: 30rpx;
  text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.18);
}

.static-template-card__body {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  padding: 14rpx;
}

.static-template-card--wide .static-template-card__body {
  flex: 1;
  padding: 0 0 0 14rpx;
}

.static-template-card__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8rpx;
}

.static-template-card__title {
  color: $text-title;
  font-size: 22rpx;
  font-weight: 600;
  line-height: 30rpx;
}

.static-template-card__status {
  border-radius: 16rpx;
  background: rgba(34, 197, 94, 0.12);
  color: $brand-success;
  font-size: 18rpx;
  line-height: 28rpx;
  padding: 0 8rpx;
}

.static-template-card__subtitle {
  color: $text-muted;
  font-size: 18rpx;
  line-height: 26rpx;
}

.static-template-card__price {
  color: $brand-primary;
  font-size: 20rpx;
  line-height: 28rpx;
}
</style>
