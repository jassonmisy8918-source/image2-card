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
    <view v-if="paymentNotice" :class="['payment-sync-card', `payment-sync-card--${paymentNotice.type}`]">
      <view class="row-between">
        <text class="title-sm">{{ paymentNotice.title }}</text>
        <text class="status-pill" :class="paymentNoticeStatusClass">{{ paymentNotice.status }}</text>
      </view>
      <text class="meta-text">{{ paymentNotice.description }}</text>
      <button v-if="paymentNotice.targetUrl" class="secondary-button compact-button" @tap="goPaymentRecords(paymentNotice.targetUrl)">
        {{ configStore.config.recharge.records_button_text }}
      </button>
    </view>

    <view class="section">
      <text class="section-title">{{ configStore.config.recharge.title }}</text>
      <text class="section-subtitle">{{ configStore.config.recharge.subtitle }}</text>
      <view v-if="loadingPackages" class="card">
        <text class="meta-text">{{ configStore.config.recharge.packages_loading_text }}</text>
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
          <text v-if="packageBonus(item)" class="package-bonus">
            {{ configStore.config.recharge.package_bonus_prefix }} {{ packageBonus(item) }} {{ configStore.diamondUnit }}
          </text>
          <text v-if="item.description" class="package-description">{{ item.description }}</text>
          <text class="package-price">{{ formatCents(packageAmount(item)) }}</text>
        </view>
      </view>
      <view v-else-if="packagesError" class="stack">
        <EmptyState :text="packagesError" />
        <button class="secondary-button" @tap="loadPackages">{{ configStore.config.recharge.reload_packages_text }}</button>
      </view>
      <EmptyState v-else :text="configStore.config.recharge.packages_empty_text" />
    </view>

    <view class="card stack payment-card">
      <view class="row-between">
        <text class="title-sm">{{ selectedPackage ? configStore.config.recharge.package_rules_title : configStore.config.recharge.payment_title }}</text>
        <text class="status-pill status-pill--success">{{ configStore.config.recharge.payment_method_text }}</text>
      </view>
      <template v-if="selectedPackage">
        <text class="meta-text">
          {{ selectedPackage.name }}：{{ packageDiamonds(selectedPackage) }} {{ configStore.diamondUnit }}，支付 {{ formatCents(packageAmount(selectedPackage)) }}
        </text>
        <text v-if="packageBonus(selectedPackage)" class="meta-text">
          {{ configStore.config.recharge.package_bonus_prefix }} {{ packageBonus(selectedPackage) }} {{ configStore.diamondUnit }}
        </text>
        <text v-if="selectedPackage.description" class="meta-text">{{ selectedPackage.description }}</text>
      </template>
      <text class="meta-text">{{ configStore.config.recharge.payment_security_text }}</text>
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
import { useConfigStore, useUserStore } from '@/stores';
import type { BalanceOverview, RechargeOrderResult, RechargePackage } from '@/types';

type PaymentNoticeType = 'success' | 'warning' | 'danger';

interface PaymentNotice {
  type: PaymentNoticeType;
  title: string;
  status: string;
  description: string;
  targetUrl?: string;
}

const configStore = useConfigStore();
const userStore = useUserStore();
const balance = ref<BalanceOverview | null>(null);
const packages = ref<RechargePackage[]>([]);
const packagesError = ref('');
const balanceError = ref('');
const selectedPackageId = ref('');
const paying = ref(false);
const balanceLoading = ref(true);
const loadingPackages = ref(true);
const paymentNotice = ref<PaymentNotice | null>(null);

const selectedPackage = computed(() => packages.value.find((item) => String(item.id) === selectedPackageId.value));
const paymentNoticeStatusClass = computed(() => {
  if (paymentNotice.value?.type === 'success') {
    return 'status-pill--success';
  }
  if (paymentNotice.value?.type === 'warning') {
    return 'status-pill--warning';
  }
  return 'status-pill--danger';
});
const balanceSubtitle = computed(() => {
  if (balanceLoading.value) {
    return configStore.config.recharge.balance_loading_text;
  }
  if (balanceError.value) {
    return configStore.config.recharge.balance_unavailable_text;
  }
  return configStore.config.recharge.balance_subtitle;
});

onMounted(async () => {
  void configStore.loadConfig();
  await Promise.all([loadBalance(), loadPackages()]);
});

async function loadBalance() {
  balanceLoading.value = true;
  balanceError.value = '';
  try {
    const latestBalance = await fetchBalance();
    balance.value = latestBalance;
    userStore.balance = latestBalance;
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
    packagesError.value = configStore.config.recharge.packages_error_text;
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
  paymentNotice.value = null;
  let orderCreated = false;
  let orderId: string | number | undefined;
  try {
    const result = await createRechargeOrder(selectedPackage.value.id);
    orderCreated = true;
    orderId = result.order?.id;
    const paymentParams = extractPaymentParams(result);

    if (!paymentParams) {
      await syncPaymentResult({
        type: 'warning',
        title: '订单已创建',
        status: '待同步',
        description: '后端暂未返回支付参数，已刷新余额，可到订单记录查看最新状态。',
        targetUrl: paymentTargetUrl('pending', result)
      });
      return;
    }

    await requestWechatPayment(paymentParams);
    await syncPaymentResult({
      type: 'success',
      title: '支付成功',
      status: '同步中',
      description: '正在同步后端订单和钻石余额，稍后将进入订单详情查看到账结果。',
      targetUrl: paymentTargetUrl('success', result)
    });
  } catch (error) {
    if (!orderCreated) {
      paymentNotice.value = {
        type: 'danger',
        title: '订单创建失败',
        status: '未提交',
        description: error instanceof Error ? error.message : '请稍后重新选择套餐发起充值。'
      };
      uni.showToast({ title: '订单创建失败', icon: 'none' });
      return;
    }

    await syncPaymentResult({
      type: 'warning',
      title: '支付未完成',
      status: '待确认',
      description: '已刷新余额，支付结果以后端订单同步为准，可在订单记录中继续查看。',
      targetUrl: paymentTargetUrl('failed', orderId)
    });
  } finally {
    paying.value = false;
  }
}

async function syncPaymentResult(notice: PaymentNotice) {
  paymentNotice.value = notice;
  uni.showToast({ title: notice.title, icon: notice.type === 'success' ? 'success' : 'none' });
  await loadBalance();
  const targetUrl = notice.targetUrl;
  if (targetUrl) {
    setTimeout(() => {
      goPaymentRecords(targetUrl);
    }, 700);
  }
}

function goPaymentRecords(url: string) {
  uni.navigateTo({ url });
}

function paymentTargetUrl(fromPayment: 'success' | 'pending' | 'failed', source?: RechargeOrderResult | string | number): string {
  const orderId = typeof source === 'object' ? source.order?.id : source;
  const query = [`fromPayment=${fromPayment}`];
  if (orderId !== undefined && orderId !== null && String(orderId).length > 0) {
    query.push(`orderId=${encodeURIComponent(String(orderId))}`);
  }

  return `/pages/orders/index?${query.join('&')}`;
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
.package-description,
.package-price {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  line-height: 36rpx;
  color: $text-muted;
}

.package-description {
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.payment-card {
  margin-bottom: 140rpx;
}

.payment-sync-card {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 32rpx;
  padding: 32rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.payment-sync-card--success {
  border: 2rpx solid rgba(34, 197, 94, 0.28);
}

.payment-sync-card--warning {
  border: 2rpx solid rgba(245, 158, 11, 0.3);
}

.payment-sync-card--danger {
  border: 2rpx solid rgba(239, 68, 68, 0.24);
}
</style>
