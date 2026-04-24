<template>
  <view class="page">
    <view class="card stack">
      <text class="title-sm">My Account</text>
      <text class="value-text">{{ user.balance?.diamonds ?? 0 }} diamonds</text>
      <button class="secondary-button" @tap="go('/pages/wallet/balance/index')">Balance</button>
      <button class="secondary-button" @tap="go('/pages/orders/index')">Orders</button>
      <button class="secondary-button" @tap="go('/pages/recharge-records/index')">Recharge records</button>
      <button class="secondary-button" @tap="go('/pages/rewards/ad/index')">Ad rewards</button>
      <button class="secondary-button" @tap="go('/pages/rewards/invite/index')">Invite rewards</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';

import { useUserStore } from '@/stores';

const user = useUserStore();

onMounted(() => {
  void user.refreshBalance();
});

function go(url: string) {
  uni.navigateTo({ url });
}
</script>

