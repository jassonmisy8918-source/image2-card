<template>
  <view class="page">
    <view class="card stack">
      <text class="title-sm">Invite Rewards</text>
      <text class="meta-text">Invite code: {{ inviteInfo.invite_code || '-' }}</text>
    </view>
    <view class="section stack">
      <view v-for="item in items" :key="item.id" class="card">
        <text class="title-sm">{{ item.title }}</text>
        <text class="meta-text">{{ item.createdAt ?? item.created_at ?? '-' }}</text>
      </view>
      <EmptyState v-if="!items.length" text="No invite rewards yet." />
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';

import { fetchInviteInfo, fetchInviteRewardRecords } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { RewardRecord } from '@/types';

const inviteInfo = reactive<Record<string, unknown>>({});
const items = ref<RewardRecord[]>([]);

onMounted(async () => {
  Object.assign(inviteInfo, await fetchInviteInfo());
  const result = await fetchInviteRewardRecords();
  items.value = result.items;
});
</script>
