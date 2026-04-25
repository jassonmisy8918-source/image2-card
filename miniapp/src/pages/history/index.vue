<template>
  <view class="page history-page">
    <view class="page-hero">
      <text class="page-title">{{ configStore.config.records.history_title }}</text>
      <text class="page-subtitle">{{ configStore.config.records.history_subtitle }}</text>
    </view>

    <view class="tabs">
      <view v-for="tab in tabs" :key="tab.value" :class="['tab', { 'tab--active': activeTab === tab.value }]" @tap="activeTab = tab.value">
        {{ tab.label }}
      </view>
    </view>

    <view v-if="loading" class="card section">
      <text class="meta-text">{{ configStore.config.records.loading_text }}</text>
    </view>
    <view v-else-if="errorText" class="section stack">
      <EmptyState :text="errorText" />
      <button class="secondary-button" @tap="loadItems">{{ configStore.config.records.reload_text }}</button>
    </view>
    <view v-else-if="filteredItems.length" class="stack section">
      <view v-for="item in filteredItems" :key="item.id" class="history-card" @tap="openTask(item.id)">
        <image v-if="coverImage(item)" class="history-cover" :src="coverImage(item)" mode="aspectFill" />
        <view v-else class="history-cover">{{ statusText(item.status) }}</view>
        <view class="history-body stack">
          <view class="row-between">
            <text class="title-sm">{{ taskName(item) }}</text>
            <text :class="['status-pill', statusClass(item.status)]">{{ statusText(item.status) }}</text>
          </view>
          <text class="meta-text">{{ item.createdAt ?? '-' }}</text>
          <text class="price-text">💎 {{ item.costDiamonds ?? item.diamonds ?? 0 }}</text>
          <view class="history-actions">
            <button class="secondary-button compact-button" @tap.stop="openTask(item.id)">查看详情</button>
            <button
              v-if="canRetryItem(item)"
              class="primary-button compact-button"
              :loading="retryingId === String(item.id)"
              :disabled="Boolean(retryingId)"
              @tap.stop="retryFromList(item)"
            >
              失败重试
            </button>
          </view>
        </view>
      </view>
    </view>
    <EmptyState v-else text="暂无生成记录" />
    <CenterCreateTab />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';

import { fetchMyGenerations, retryGeneration } from '@/api';
import CenterCreateTab from '@/components/CenterCreateTab.vue';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { GenerationTask } from '@/types';

const configStore = useConfigStore();
const items = ref<GenerationTask[]>([]);
const loading = ref(true);
const errorText = ref('');
const activeTab = ref('all');
const retryingId = ref('');
const hasLoaded = ref(false);
const tabs = [
  { label: '全部', value: 'all' },
  { label: '进行中', value: 'running' },
  { label: '已完成', value: 'done' },
  { label: '失败', value: 'failed' }
];
const filteredItems = computed(() => {
  if (activeTab.value === 'all') {
    return items.value;
  }
  if (activeTab.value === 'running') {
    return items.value.filter((item) => ['pending', 'queued', 'processing'].includes(item.status));
  }
  if (activeTab.value === 'done') {
    return items.value.filter((item) => ['done', 'succeeded'].includes(item.status));
  }
  return items.value.filter((item) => ['failed', 'cancelled'].includes(item.status));
});

onMounted(() => {
  void configStore.loadConfig();
  void loadItems();
});

onShow(() => {
  if (hasLoaded.value) {
    void loadItems();
  }
});

async function loadItems() {
  loading.value = true;
  errorText.value = '';
  try {
    const result = await fetchMyGenerations();
    items.value = result.items;
  } catch (error) {
    items.value = [];
    errorText.value = error instanceof Error ? error.message : '生成历史加载失败';
  } finally {
    loading.value = false;
    hasLoaded.value = true;
  }
}

function openTask(id: string | number) {
  uni.navigateTo({ url: `/pages/generate/status/index?id=${id}` });
}

function canRetryItem(item: GenerationTask): boolean {
  return item.status === 'failed';
}

async function retryFromList(item: GenerationTask) {
  if (!canRetryItem(item)) {
    uni.showToast({ title: '当前任务暂不能重试', icon: 'none' });
    return;
  }

  retryingId.value = String(item.id);
  try {
    const result = await retryGeneration(String(item.id));
    const nextTaskId = result.task?.id ? String(result.task.id) : String(item.id);
    uni.navigateTo({ url: `/pages/generate/status/index?id=${nextTaskId}` });
  } catch {
    uni.showToast({ title: '重试失败，请稍后再试', icon: 'none' });
  } finally {
    retryingId.value = '';
  }
}

function coverImage(item: GenerationTask): string {
  return (
    item.resultImages?.[0] ??
    item.generatedImages?.[0] ??
    item.storedImages?.[0] ??
    item.inputImageUrl ??
    ''
  );
}

function taskName(item: GenerationTask): string {
  return item.imageTypeName ?? String(item.imageTypeId ?? 'AI 图片');
}

function statusText(status: GenerationTask['status']) {
  const statusMap: Record<string, string> = {
    pending: '等待中',
    queued: '排队中',
    processing: '生成中',
    done: '已完成',
    succeeded: '已完成',
    failed: '失败',
    cancelled: '已取消'
  };

  return statusMap[status] ?? status;
}

function statusClass(status: GenerationTask['status']) {
  if (status === 'failed' || status === 'cancelled') {
    return 'status-pill--danger';
  }

  if (status === 'pending' || status === 'queued' || status === 'processing') {
    return 'status-pill--warning';
  }

  return 'status-pill--success';
}
</script>

<style scoped lang="scss">
@import '../../../uni.scss';

.history-page {
  padding-bottom: 144rpx;
}

.tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 32rpx;
}

.tab {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 64rpx;
  border-radius: 16rpx;
  background: #ffffff;
  color: $text-muted;
  font-size: 24rpx;
}

.tab--active {
  border: 2rpx solid $brand-primary;
  color: $brand-primary;
}

.history-card {
  display: grid;
  grid-template-columns: 128rpx minmax(0, 1fr);
  gap: 24rpx;
  padding: 24rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.history-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 128rpx;
  height: 128rpx;
  border-radius: 24rpx;
  background: linear-gradient(135deg, #edebff 0%, #f3edff 100%);
  color: $brand-primary;
  font-size: 22rpx;
}

.history-body {
  min-width: 0;
}

.history-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
</style>
