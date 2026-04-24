<template>
  <view class="page">
    <view class="card stack">
      <text class="title-sm">Generation Status</text>
      <text class="status-pill status-pill--warning">{{ task?.status || 'loading' }}</text>
      <text class="meta-text">Task ID: {{ taskId }}</text>
      <button class="secondary-button" @tap="refresh">Refresh</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { fetchGeneration } from '@/api';
import type { GenerationTask } from '@/types';

const taskId = ref('');
const task = ref<GenerationTask | null>(null);

onLoad((query) => {
  taskId.value = typeof query?.id === 'string' ? query.id : '';
  void refresh();
});

async function refresh() {
  if (!taskId.value) {
    return;
  }
  const result = await fetchGeneration(taskId.value);
  task.value = result.task;
}
</script>

