<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">{{ balance?.diamonds ?? 0 }}</text>
      <text class="page-subtitle">Available diamonds</text>
    </view>
    <view class="section grid-2">
      <button class="primary-button" @tap="createOrder">Recharge</button>
      <button class="secondary-button" @tap="goLedgers">Ledgers</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { createRechargeOrder, fetchBalance } from '@/api';
import type { BalanceOverview } from '@/types';

const balance = ref<BalanceOverview | null>(null);

onMounted(async () => {
  balance.value = await fetchBalance();
});

async function createOrder() {
  await createRechargeOrder('1');
  uni.showToast({ title: 'Order created', icon: 'none' });
}

function goLedgers() {
  uni.navigateTo({ url: '/pages/wallet/diamond-records/index' });
}
</script>

