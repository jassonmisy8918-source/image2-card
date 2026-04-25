<template>
  <view class="page">
    <view class="card stack">
      <view class="row-between">
        <text class="title-sm">{{ pageTitle }}</text>
        <text :class="['status-pill', statusClass]">{{ taskStatusText }}</text>
      </view>
      <text class="meta-text">{{ configStore.config.status.task_id_label }}: {{ taskId || '-' }}</text>
      <text v-if="task?.failureReason" class="error-text">
        {{ task.failureReason }}
      </text>
      <button class="secondary-button" @tap="refresh">{{ configStore.config.status.refresh_text }}</button>
    </view>

    <view class="section card stack">
      <text class="section-title detail-title">任务详情</text>
      <view v-for="row in detailRows" :key="row.label" class="detail-row">
        <text class="meta-text">{{ row.label }}</text>
        <text class="detail-value">{{ row.value }}</text>
      </view>
      <EmptyState v-if="!task && !loading" text="任务详情暂不可用" />
      <text v-if="loading" class="meta-text">任务加载中...</text>
    </view>

    <view v-if="isCompleted" class="section stack">
      <text class="section-title">{{ configStore.config.result.title }}</text>
      <view v-if="resultImages.length" class="result-grid">
        <image
          v-for="url in resultImages"
          :key="url"
          class="result-image"
          mode="aspectFill"
          :src="url"
          @tap="preview(url)"
        />
      </view>
      <EmptyState v-else text="生成完成，但后端暂未返回图片地址" />

      <view class="action-grid">
        <button class="primary-button" @tap="saveImages">{{ configStore.config.result.save_button_text }}</button>
        <button class="secondary-button" open-type="share">{{ configStore.config.result.share_button_text }}</button>
        <button class="secondary-button" @tap="regenerate">{{ configStore.config.result.regenerate_button_text }}</button>
      </view>
    </view>

    <view v-else class="section stack">
      <button class="primary-button" :loading="retrying" :disabled="!canRetry" @tap="retryTask">重新生成</button>
      <text class="meta-text">失败任务可直接重试；进行中的任务请稍后刷新。</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app';

import { fetchGeneration, retryGeneration } from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { useConfigStore } from '@/stores';
import type { GenerationTask } from '@/types';

const configStore = useConfigStore();
const taskId = ref('');
const task = ref<GenerationTask | null>(null);
const loading = ref(false);
const retrying = ref(false);

const isCompleted = computed(() => ['done', 'succeeded'].includes(task.value?.status ?? ''));
const canRetry = computed(() => Boolean(taskId.value && task.value?.status === 'failed'));
const pageTitle = computed(() => (isCompleted.value ? configStore.config.result.title : configStore.config.status.title));
const resultImages = computed(() => collectImages(task.value));
const detailRows = computed(() => {
  const count = task.value?.generateCount ?? task.value?.count ?? resultImages.value.length;

  return [
    { label: '任务 ID', value: taskId.value || '-' },
    {
      label: '图片类型',
      value: task.value?.imageTypeName ?? String(task.value?.imageTypeId ?? '-')
    },
    { label: '生成数量', value: count ? `${count} 张` : '-' },
    { label: '消耗钻石', value: String(task.value?.costDiamonds ?? task.value?.diamonds ?? '-') },
    { label: '创建时间', value: task.value?.createdAt ?? '-' },
    { label: '更新时间', value: task.value?.updatedAt ?? '-' }
  ];
});
const taskStatusText = computed(() => {
  if (!task.value?.status) {
    return loading.value ? configStore.config.status.loading_text : '未知';
  }

  const statusMap: Record<string, string> = {
    pending: '等待中',
    queued: '排队中',
    processing: '生成中',
    done: '已完成',
    succeeded: '已完成',
    failed: '生成失败',
    cancelled: '已取消'
  };

  return statusMap[task.value.status] || task.value.status;
});
const statusClass = computed(() => {
  if (task.value?.status === 'failed' || task.value?.status === 'cancelled') {
    return 'status-pill--danger';
  }

  if (isCompleted.value) {
    return 'status-pill--success';
  }

  return 'status-pill--warning';
});

onLoad((query) => {
  void configStore.loadConfig();
  taskId.value = typeof query?.id === 'string' ? query.id : '';
  void refresh();
});

onShareAppMessage(() => ({
  title: configStore.config.result.title,
  path: taskId.value ? `/pages/generate/status/index?id=${taskId.value}` : '/pages/home/index',
  imageUrl: resultImages.value[0]
}));

async function refresh() {
  if (!taskId.value) {
    return;
  }

  loading.value = true;
  try {
    const result = await fetchGeneration(taskId.value);
    task.value = result.task;
  } catch {
    uni.showToast({ title: '任务加载失败', icon: 'none' });
  } finally {
    loading.value = false;
  }
}

function collectImages(source: GenerationTask | null): string[] {
  if (!source) {
    return [];
  }

  return [
    ...(source.resultImages ?? []),
    ...(source.generatedImages ?? []),
    ...(source.storedImages ?? [])
  ].filter((url, index, all): url is string => typeof url === 'string' && url.length > 0 && all.indexOf(url) === index);
}

function preview(url: string) {
  uni.previewImage({
    current: url,
    urls: resultImages.value
  });
}

async function saveImages() {
  if (!resultImages.value.length) {
    uni.showToast({ title: '暂无可保存图片', icon: 'none' });
    return;
  }

  try {
    for (const url of resultImages.value) {
      await saveImage(url);
    }
    uni.showToast({ title: '图片已保存', icon: 'success' });
  } catch {
    uni.showToast({ title: '保存失败，请检查相册权限', icon: 'none' });
  }
}

function saveImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    uni.getImageInfo({
      src: url,
      success: (info) => {
        uni.saveImageToPhotosAlbum({
          filePath: info.path,
          success: () => resolve(),
          fail: reject
        });
      },
      fail: reject
    });
  });
}

function regenerate() {
  const imageTypeId = task.value?.imageTypeId;
  const query = imageTypeId ? `?imageTypeId=${imageTypeId}` : '';
  uni.navigateTo({ url: `/pages/generate/upload/index${query}` });
}

async function retryTask() {
  if (!canRetry.value) {
    uni.showToast({ title: '当前任务暂不能重试', icon: 'none' });
    return;
  }

  retrying.value = true;
  try {
    const result = await retryGeneration(taskId.value);
    const nextTaskId = result.task?.id ? String(result.task.id) : taskId.value;
    uni.redirectTo({ url: `/pages/generate/status/index?id=${nextTaskId}` });
  } catch {
    uni.showToast({ title: '重试失败，请稍后再试', icon: 'none' });
  } finally {
    retrying.value = false;
  }
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.result-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24rpx;
}

.result-image {
  width: 100%;
  height: 320rpx;
  border-radius: 32rpx;
  background: #edebff;
  box-shadow: $shadow-soft;
}

.action-grid {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.error-text {
  font-size: 24rpx;
  line-height: 36rpx;
  color: $brand-danger;
}

.detail-title {
  margin-bottom: 0;
}

.detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  padding: 16rpx 0;
  border-bottom: 2rpx solid #f3f4f8;
}

.detail-row:last-child {
  border-bottom: 0;
}

.detail-value {
  max-width: 420rpx;
  color: $text-title;
  font-size: 26rpx;
  line-height: 40rpx;
  text-align: right;
  word-break: break-all;
}
</style>
