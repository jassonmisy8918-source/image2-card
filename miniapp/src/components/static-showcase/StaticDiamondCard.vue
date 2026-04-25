<template>
  <view class="static-diamond-card" :class="{ 'static-diamond-card--compact': compact }">
    <view>
      <text class="static-diamond-card__label">{{ label }}</text>
      <text class="static-diamond-card__amount">{{ amount }}</text>
    </view>
    <text v-if="action" class="static-diamond-card__action">{{ action }}</text>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string;
    amount?: string | number;
    action?: string;
    compact?: boolean;
  }>(),
  {
    label: '钻石余额',
    amount: 1200,
    action: '',
    compact: false
  }
);
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.static-diamond-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 120rpx;
  padding: 24rpx;
  border-radius: 32rpx;
  background: $brand-gradient;
  color: #ffffff;
  box-shadow: $shadow-soft;
}

.static-diamond-card--compact {
  min-height: 96rpx;
}

.static-diamond-card__label {
  display: block;
  color: rgba(255, 255, 255, 0.86);
  font-size: 22rpx;
  line-height: 30rpx;
}

.static-diamond-card__amount {
  display: block;
  margin-top: 8rpx;
  color: #ffffff;
  font-size: 44rpx;
  font-weight: 700;
  line-height: 52rpx;
}

.static-diamond-card__action {
  min-width: 76rpx;
  padding: 10rpx 18rpx;
  border-radius: 24rpx;
  background: #ffffff;
  color: $brand-primary;
  font-size: 22rpx;
  font-weight: 600;
  line-height: 28rpx;
  text-align: center;
}
</style>
