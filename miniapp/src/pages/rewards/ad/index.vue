<template>
  <view class="page">
    <view class="card stack">
      <text class="title-sm">Ad Rewards</text>
      <button class="primary-button" @tap="claim">Claim test ad reward</button>
    </view>
    <view class="section stack">
      <view v-for="item in items" :key="item.id" class="card">
        <text class="title-sm">{{ item.title }}</text>
        <text class="meta-text">{{ item.createdAt ?? item.created_at ?? '-' }}</text>
      </view>
      <EmptyState v-if="!items.length" text="No ad rewards yet." />
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { claimAdReward, fetchAdRewardRecords } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import type { RewardRecord } from '@/types';

const items = ref<RewardRecord[]>([]);

onMounted(load);

async function load() {
  const result = await fetchAdRewardRecords();
  items.value = result.items;
}

async function claim() {
  await claimAdReward({ rewardToken: String(Date.now()), adUnitId: 'test-ad-unit' });
  await load();
}
</script>
