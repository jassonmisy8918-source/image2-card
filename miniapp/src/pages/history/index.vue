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

    <view class="filter-card">
      <view class="filter-search">
        <text class="filter-search__icon">搜</text>
        <input
          v-model.trim="keyword"
          class="filter-search__input"
          confirm-type="search"
          placeholder="搜索模板名称或任务 ID"
          placeholder-class="filter-search__placeholder"
        />
        <text v-if="keyword" class="filter-search__clear" @tap="keyword = ''">清除</text>
      </view>
      <view class="filter-row">
        <view
          v-for="item in dateFilters"
          :key="item.value"
          :class="['filter-chip', { 'filter-chip--active': activeDateFilter === item.value }]"
          @tap="activeDateFilter = item.value"
        >
          {{ item.label }}
        </view>
      </view>
      <view class="filter-meta row-between">
        <text class="meta-text">{{ filterSummary }}</text>
        <text v-if="hasActiveFilters" class="filter-reset" @tap="resetFilters">重置筛选</text>
      </view>
    </view>

    <view class="quick-card">
      <view class="row-between">
        <view class="quick-card__copy">
          <text class="title-sm">下一步</text>
          <text class="meta-text">{{ quickSummary }}</text>
        </view>
        <button class="secondary-button compact-button" @tap="resetFilters">看全部</button>
      </view>
      <view class="quick-actions">
        <button v-for="item in quickActions" :key="item.url" class="quick-action" @tap="go(item.url)">
          <text class="quick-action__title">{{ item.title }}</text>
          <text class="quick-action__hint">{{ item.hint }}</text>
        </button>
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
              v-if="canDeleteItem(item)"
              class="secondary-button compact-button danger-button"
              :loading="deletingId === String(item.id)"
              :disabled="Boolean(deletingId)"
              @tap.stop="deleteFromList(item)"
            >
              {{ deleteButtonText(item) }}
            </button>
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
    <view v-else class="section stack">
      <EmptyState :text="hasActiveFilters ? '当前筛选下暂无生成记录' : '暂无生成记录'" />
      <button v-if="hasActiveFilters" class="secondary-button" @tap="resetFilters">查看全部记录</button>
      <button v-else class="primary-button" @tap="go('/pages/generate/upload/index')">去创作第一张图片</button>
    </view>
    <CenterCreateTab />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';

import { deleteGeneration, fetchMyGenerations, retryGeneration } from '@/api';
import CenterCreateTab from '@/components/CenterCreateTab.vue';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { GenerationTask } from '@/types';

const configStore = useConfigStore();
const items = ref<GenerationTask[]>([]);
const loading = ref(true);
const errorText = ref('');
const activeTab = ref('all');
const keyword = ref('');
const activeDateFilter = ref('all');
const retryingId = ref('');
const deletingId = ref('');
const hasLoaded = ref(false);
const tabs = [
  { label: '全部', value: 'all' },
  { label: '进行中', value: 'running' },
  { label: '已完成', value: 'done' },
  { label: '失败', value: 'failed' }
];
const dateFilters = [
  { label: '全部时间', value: 'all' },
  { label: '今天', value: 'today' },
  { label: '近 7 天', value: '7d' },
  { label: '近 30 天', value: '30d' }
];
const quickActions = [
  { title: '继续创作', hint: '上传图片生成新作品', url: '/pages/generate/upload/index' },
  { title: '看广告领钻', hint: '补充生成所需钻石', url: '/pages/rewards/ad/index' },
  { title: '邀请好友', hint: '分享邀请码拿奖励', url: '/pages/rewards/invite/index' }
];
const filteredItems = computed(() => {
  const searchText = keyword.value.trim().toLowerCase();

  return items.value.filter((item) => matchesStatus(item) && matchesKeyword(item, searchText) && matchesDate(item));
});
const hasActiveFilters = computed(() => activeTab.value !== 'all' || activeDateFilter.value !== 'all' || keyword.value.trim().length > 0);
const quickSummary = computed(() => {
  if (loading.value) {
    return '正在同步历史记录';
  }
  if (errorText.value) {
    return '历史暂未加载，可先查看奖励入口';
  }
  if (filteredItems.value.length) {
    return `当前可查看 ${filteredItems.value.length} 条记录`;
  }

  return hasActiveFilters.value ? '换个筛选条件或继续创作' : '从创作或奖励入口开始';
});
const filterSummary = computed(() => {
  const total = items.value.length;
  const count = filteredItems.value.length;

  if (!hasActiveFilters.value) {
    return total ? `共 ${total} 条生成记录` : '暂无生成记录';
  }

  return `已筛选 ${count}/${total} 条记录`;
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

function go(url: string) {
  if (url === '/pages/generate/upload/index') {
    uni.switchTab({ url });
    return;
  }

  uni.navigateTo({ url });
}

function resetFilters() {
  activeTab.value = 'all';
  activeDateFilter.value = 'all';
  keyword.value = '';
}

function matchesStatus(item: GenerationTask): boolean {
  if (activeTab.value === 'all') {
    return true;
  }
  if (activeTab.value === 'running') {
    return ['pending', 'queued', 'processing'].includes(item.status);
  }
  if (activeTab.value === 'done') {
    return ['done', 'succeeded'].includes(item.status);
  }

  return ['failed', 'cancelled'].includes(item.status);
}

function matchesKeyword(item: GenerationTask, searchText: string): boolean {
  if (!searchText) {
    return true;
  }

  return [taskName(item), item.id, item.imageTypeId, item.prompt]
    .filter((value) => value !== undefined && value !== null)
    .some((value) => String(value).toLowerCase().includes(searchText));
}

function matchesDate(item: GenerationTask): boolean {
  if (activeDateFilter.value === 'all') {
    return true;
  }

  const createdAt = parseDate(item.createdAt);
  if (!createdAt) {
    return false;
  }

  const now = new Date();
  if (activeDateFilter.value === 'today') {
    return createdAt.toDateString() === now.toDateString();
  }

  const days = activeDateFilter.value === '7d' ? 7 : 30;
  const startTime = now.getTime() - days * 24 * 60 * 60 * 1000;
  return createdAt.getTime() >= startTime && createdAt.getTime() <= now.getTime();
}

function parseDate(value?: string): Date | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value.replace(/-/g, '/'));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function canRetryItem(item: GenerationTask): boolean {
  return ['failed', 'cancelled'].includes(item.status);
}

function canDeleteItem(item: GenerationTask): boolean {
  return item.status !== 'processing';
}

function deleteButtonText(item: GenerationTask): string {
  return ['pending', 'queued'].includes(item.status) ? '取消并删除' : '删除记录';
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

function confirmDelete(item: GenerationTask): Promise<boolean> {
  const content = ['pending', 'queued'].includes(item.status)
    ? '该任务还在排队，删除前会先取消任务并退回钻石。'
    : '删除后该任务将从历史记录中移除。';

  return new Promise((resolve) => {
    uni.showModal({
      title: '确认删除',
      content,
      confirmText: '确认',
      cancelText: '再想想',
      success: (result) => resolve(result.confirm === true),
      fail: () => resolve(false)
    });
  });
}

async function deleteFromList(item: GenerationTask) {
  if (!canDeleteItem(item)) {
    uni.showToast({ title: '生成中任务暂不能删除', icon: 'none' });
    return;
  }

  const confirmed = await confirmDelete(item);
  if (!confirmed) {
    return;
  }

  deletingId.value = String(item.id);
  try {
    await deleteGeneration(String(item.id));
    items.value = items.value.filter((current) => String(current.id) !== String(item.id));
    uni.showToast({ title: '记录已删除', icon: 'success' });
  } catch {
    uni.showToast({ title: '删除失败，请稍后再试', icon: 'none' });
  } finally {
    deletingId.value = '';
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

.filter-card {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 24rpx;
  padding: 24rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.filter-search {
  display: flex;
  align-items: center;
  gap: 16rpx;
  min-height: 72rpx;
  padding: 0 20rpx;
  border: 2rpx solid rgba(108, 92, 231, 0.14);
  border-radius: 20rpx;
  background: #f8f7ff;
}

.filter-search__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  border-radius: 16rpx;
  background: rgba(108, 92, 231, 0.12);
  color: $brand-primary;
  font-size: 22rpx;
  font-weight: 600;
}

.filter-search__input {
  flex: 1;
  min-width: 0;
  height: 72rpx;
  color: $text-title;
  font-size: 26rpx;
}

.filter-search__placeholder {
  color: $text-muted;
}

.filter-search__clear,
.filter-reset {
  color: $brand-primary;
  font-size: 24rpx;
  line-height: 36rpx;
}

.filter-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12rpx;
}

.filter-chip {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 56rpx;
  border-radius: 16rpx;
  background: #f1f3f8;
  color: $text-muted;
  font-size: 24rpx;
}

.filter-chip--active {
  background: rgba(108, 92, 231, 0.12);
  color: $brand-primary;
  font-weight: 600;
}

.filter-meta {
  min-height: 36rpx;
}

.quick-card {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-top: 24rpx;
  padding: 24rpx;
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.quick-card__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4rpx;
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16rpx;
}

.quick-action {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 8rpx;
  min-height: 120rpx;
  padding: 20rpx 16rpx;
  border-radius: 16rpx;
  background: rgba(108, 92, 231, 0.1);
  text-align: left;
}

.quick-action__title {
  color: $brand-primary;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 36rpx;
}

.quick-action__hint {
  color: $text-muted;
  font-size: 22rpx;
  line-height: 32rpx;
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

.danger-button {
  border-color: rgba(255, 118, 117, 0.36);
  color: $brand-danger;
}
</style>
