<template>
  <view class="page login-page">
    <view class="page-hero">
      <text class="page-title">Images2 Pro</text>
      <text class="page-subtitle">WeChat login for AI image generation, recharge, rewards, and history.</text>
    </view>

    <view class="section stack">
      <button class="primary-button" :loading="loading" @tap="handleLogin">Login with WeChat</button>
      <text class="meta-text">{{ SECURITY_BOUNDARY_NOTE }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';

import { SECURITY_BOUNDARY_NOTE } from '@/config/app';
import { useAuthStore } from '@/stores';

const auth = useAuthStore();
const loading = ref(false);

async function handleLogin() {
  loading.value = true;
  try {
    await auth.login();
    uni.switchTab({ url: '/pages/home/index' });
  } finally {
    loading.value = false;
  }
}
</script>

