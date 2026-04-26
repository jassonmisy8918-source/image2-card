<template>
  <view class="page login-page">
    <view class="page-hero">
      <text class="page-title">{{ loginText.title }}</text>
      <text class="page-subtitle">{{ loginText.subtitle }}</text>
    </view>

    <view class="section stack">
      <button class="primary-button" :loading="loading" @tap="handleLogin">{{ loginText.buttonText }}</button>
      <text class="meta-text">{{ loginText.securityNote }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { useAuthStore, useConfigStore } from '@/stores';

const auth = useAuthStore();
const configStore = useConfigStore();
const loading = ref(false);
const inviteCode = ref('');
const loginText = computed(() => ({
  title: configStore.config.login.title || configStore.config.app_name || 'AI 绘图',
  subtitle: configStore.config.login.subtitle || '微信登录后即可创作头像、写真和证件照。',
  buttonText: configStore.config.login.button_text || '微信一键登录',
  securityNote: configStore.config.security_note || '配置与签名均由服务端处理，小程序只调用公开接口。'
}));

onMounted(() => {
  void configStore.loadConfig();
});

onLoad((query) => {
  const code = typeof query?.inviteCode === 'string' ? query.inviteCode : typeof query?.invite_code === 'string' ? query.invite_code : '';
  inviteCode.value = code.trim();
});

async function handleLogin() {
  loading.value = true;
  try {
    await auth.login(inviteCode.value || undefined);
    uni.switchTab({ url: '/pages/home/index' });
  } catch {
    uni.showToast({ title: '登录失败，请稍后重试', icon: 'none' });
  } finally {
    loading.value = false;
  }
}
</script>
