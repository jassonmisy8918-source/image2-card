<template>
  <view class="page recharge-page">
    <view class="page-hero">
      <text class="page-title">💎 {{ balance?.diamonds ?? 0 }}</text>
      <text class="page-subtitle">{{ balanceSubtitle }}</text>
    </view>
    <view v-if="balanceError" class="section stack">
      <EmptyState :text="balanceError" />
      <button class="secondary-button" @tap="loadBalance">重新加载余额</button>
    </view>

    <view class="section">
      <text class="section-title">{{ configStore.config.recharge.title }}</text>
      <text class="section-subtitle">{{ configStore.config.recharge.subtitle }}</text>
      <view v-if="loadingPackages" class="card">
        <text class="meta-text">套餐加载中...</text>
      </view>
      <view v-else-if="packages.length" class="package-grid">
        <view
          v-for="item in packages"
          :key="item.id"
          :class="['package-card', selectedPackageId === String(item.id) ? 'package-card--active' : '']"
          @tap="selectPackage(item.id)"
        >
          <text class="package-title">{{ item.name }}</text>
          <text class="package-diamonds">💎 {{ packageDiamonds(item) }}</text>
          <text v-if="packageBonus(item)" class="package-bonus">赠送 {{ packageBonus(item) }} 钻石</text>
          <text class="package-price">{{ formatCents(packageAmount(item)) }}</text>
        </view>
      </view>
      <view v-else-if="packagesError" class="stack">
        <EmptyState :text="packagesError" />
        <button class="secondary-button" @tap="loadPackages">重新加载套餐</button>
      </view>
      <EmptyState v-else text="暂无可用充值套餐" />
    </view>

    <view class="card stack payment-card">
      <view class="row-between">
        <text class="title-sm">支付方式</text>
        <text class="status-pill status-pill--success">{{ configStore.config.recharge.payment_method_text }}</text>
      </view>
      <text class="meta-text">支付参数由后端返回，小程序不保存微信支付密钥。</text>
    </view>

    <button class="primary-button fixed-bottom-action" :disabled="paying || !selectedPackageId" @tap="pay">
      {{ paying ? '提交中...' : configStore.config.recharge.pay_button_text }}
    </button>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { createRechargeOrder, extractPaymentParams, fetchBalance, fetchRechargePackages, requestWechatPayment } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { BalanceOverview, RechargePackage } from '@/types';

const configStore = useConfigStore();
const balance = ref<BalanceOverview | null>(null);
const packages = ref<RechargePackage[]>([]);
const packagesError = ref('');
const balanceError = ref('');
const selectedPackageId = ref('');
const paying = ref(false);
const balanceLoading = ref(true);
const loadingPackages = ref(true);

const selectedPackage = computed(() => packages.value.find((item) => String(item.id) === selectedPackageId.value));
const balanceSubtitle = computed(() => {
  if (balanceLoading.value) {
    return '余额加载中...';
  }
  if (balanceError.value) {
    return '余额暂不可用';
  }
  return '当前钻石余额';
});

onMounted(async () => {
  void configStore.loadConfig();
  await Promise.all([loadBalance(), loadPackages()]);
});

async function loadBalance() {
  balanceLoading.value = true;
  balanceError.value = '';
  try {
    balance.value = await fetchBalance();
  } catch (error) {
    balance.value = { diamonds: 0 };
    balanceError.value = error instanceof Error ? error.message : '余额加载失败';
  } finally {
    balanceLoading.value = false;
  }
}

async function loadPackages() {
  packagesError.value = '';
  loadingPackages.value = true;
  try {
    const result = await fetchRechargePackages();
    packages.value = result.items.filter((item) => item.isEnabled ?? true);
    selectedPackageId.value = packages.value[0] ? String(packages.value[0].id) : '';
  } catch {
    packages.value = [];
    packagesError.value = '充值套餐加载失败，请稍后重试';
  } finally {
    loadingPackages.value = false;
  }
}

function selectPackage(packageId: string | number) {
  selectedPackageId.value = String(packageId);
}

async function pay() {
  if (!selectedPackage.value) {
    uni.showToast({ title: '请选择充值套餐', icon: 'none' });
    return;
  }

  paying.value = true;
  try {
    const result = await createRechargeOrder(selectedPackage.value.id);
    const paymentParams = extractPaymentParams(result);

    if (!paymentParams) {
      uni.showToast({ title: '订单已创建，等待后端返回支付参数', icon: 'none' });
      return;
    }

    await requestWechatPayment(paymentParams);
    uni.showToast({ title: '支付完成', icon: 'success' });
    await loadBalance();
  } catch {
    uni.showToast({ title: '支付未完成', icon: 'none' });
  } finally {
    paying.value = false;
  }
}

function packageDiamonds(item: RechargePackage): number {
  return Number(item.diamonds ?? 0);
}

function packageBonus(item: RechargePackage): number {
  return Number(item.bonusDiamonds ?? 0);
}

function packageAmount(item: RechargePackage): number {
  return Number(item.amountCents ?? 0);
}

function formatCents(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.recharge-page {
  padding-bottom: 144rpx;
}

.package-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24rpx;
}

.package-card {
  min-height: 220rpx;
  padding: 32rpx;
  border: 2rpx solid transparent;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.package-card--active {
  border-color: $brand-primary;
  background: #f6f4ff;
}

.package-title {
  display: block;
  font-size: 28rpx;
  line-height: 40rpx;
  color: $text-title;
  font-weight: 600;
}

.package-diamonds {
  display: block;
  margin-top: 16rpx;
  font-size: 36rpx;
  line-height: 52rpx;
  color: $brand-primary;
  font-weight: 700;
}

.package-bonus,
.package-price {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  line-height: 36rpx;
  color: $text-muted;
}

.payment-card {
  margin-bottom: 140rpx;
}
</style>
