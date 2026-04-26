<template>
  <view class="page">
    <view class="card stack">
      <view class="row-between">
        <text class="title-sm">{{ pageTitle }}</text>
        <text :class="['status-pill', statusClass]">{{ taskStatusText }}</text>
      </view>
      <text class="meta-text">{{ configStore.config.status.task_id_label }}: {{ taskId || '-' }}</text>
      <text v-if="task?.failureReason" class="error-text">{{ task.failureReason }}</text>
      <text v-if="loadError" class="error-text">{{ loadError }}</text>
      <view v-if="showProgress" class="progress-track">
        <view class="progress-bar" :style="{ width: `${progressPercent}%` }" />
      </view>
      <button class="secondary-button" :loading="loading" :disabled="loading || !taskId" @tap="refresh">
        {{ configStore.config.status.refresh_text }}
      </button>
      <button class="secondary-button" @tap="goHistory">{{ configStore.config.result.task_list_button_text }}</button>
    </view>

    <view class="section card stack">
      <text class="section-title detail-title">{{ configStore.config.result.detail_title }}</text>
      <view v-if="loading" class="state-block">
        <text class="meta-text">任务加载中...</text>
      </view>
      <view v-else-if="loadError" class="state-block">
        <EmptyState :text="loadError" />
        <button class="secondary-button compact-button" @tap="refresh">重新加载</button>
      </view>
      <template v-else-if="task">
        <view v-for="row in detailRows" :key="row.label" class="detail-row">
          <text class="meta-text">{{ row.label }}</text>
          <text class="detail-value">{{ row.value }}</text>
        </view>
      </template>
      <EmptyState v-else text="任务详情暂不可用" />
    </view>

    <view v-if="isCompleted" class="section stack">
      <view class="result-header">
        <view class="stack">
          <text class="section-title result-title">{{ configStore.config.result.title }}</text>
          <text class="meta-text">{{ resultSummary }}</text>
        </view>
        <text class="result-count">{{ resultImages.length }} 张</text>
      </view>

      <view v-if="resultImages.length" class="result-grid">
        <view v-for="(url, index) in resultImages" :key="url" class="result-item" @tap="preview(url, index)">
          <image class="result-image" mode="aspectFill" :src="url" />
          <view class="result-index">
            <text>{{ index + 1 }}/{{ resultImages.length }}</text>
          </view>
        </view>
      </view>
      <EmptyState v-else :text="configStore.config.result.no_images_text" />

      <view class="card stack">
        <view class="row-between">
          <text class="title-sm">用户动作</text>
          <text class="meta-text">复制、分享和保存都会预留记录</text>
        </view>
        <view class="quick-action-grid">
          <button class="secondary-button compact-action" :disabled="!taskId" @tap="copyTaskInfo">复制任务信息</button>
          <button class="secondary-button compact-action" :disabled="!promptText" @tap="copyPrompt">复制提示词</button>
          <button class="secondary-button compact-action" open-type="share" @tap="recordShareIntent">
            {{ configStore.config.result.share_button_text }}
          </button>
          <button class="secondary-button compact-action" @tap="goHistory">
            {{ configStore.config.result.task_list_button_text }}
          </button>
        </view>
        <view class="prompt-box">
          <text class="meta-text">提示词</text>
          <text class="prompt-text">{{ promptText || '暂无提示词' }}</text>
        </view>
        <button class="primary-button" :loading="saving" :disabled="saving || !resultImages.length" @tap="saveImages">
          {{ saveButtonText }}
        </button>
        <button class="secondary-button" @tap="regenerate">{{ configStore.config.result.regenerate_button_text }}</button>
        <button class="secondary-button danger-button" :loading="deleting" :disabled="deleting" @tap="deleteTask">
          删除记录
        </button>
      </view>
    </view>

    <view v-else-if="showRetrySection" class="section stack">
      <button class="primary-button" :loading="retrying" :disabled="!canRetry" @tap="retryTask">
        {{ configStore.config.result.retry_button_text }}
      </button>
      <button class="secondary-button danger-button" :loading="deleting" :disabled="deleting" @tap="deleteTask">删除记录</button>
      <button class="secondary-button" @tap="goSupport">提交工单</button>
      <button class="secondary-button" @tap="goHistory">{{ configStore.config.result.back_history_text }}</button>
      <text class="meta-text">失败或已取消任务可以直接重试，系统会创建新的生成任务。</text>
    </view>
    <view v-else class="section card stack">
      <text class="title-sm">{{ waitingTitle }}</text>
      <text class="meta-text">{{ waitingDescription }}</text>
      <button
        v-if="canCancel"
        class="secondary-button danger-button compact-button"
        :loading="cancelling"
        :disabled="cancelling"
        @tap="cancelTask"
      >
        取消任务并退钻
      </button>
      <button
        v-if="canDelete && !canCancel"
        class="secondary-button danger-button compact-button"
        :loading="deleting"
        :disabled="deleting"
        @tap="deleteTask"
      >
        删除记录
      </button>
      <button class="secondary-button compact-button" @tap="goHistory">{{ configStore.config.result.back_history_text }}</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app';

import {
  cancelGeneration,
  deleteGeneration,
  fetchGeneration,
  recordGenerationAction,
  retryGeneration,
  type GenerationActionType
} from '@/api';
import EmptyState from '@/components/EmptyState.vue';
import { REGENERATE_CONTEXT_KEY } from '@/constants/storage';
import { useConfigStore } from '@/stores';
import type { GenerationTask } from '@/types';

const configStore = useConfigStore();
const taskId = ref('');
const task = ref<GenerationTask | null>(null);
const loading = ref(false);
const retrying = ref(false);
const cancelling = ref(false);
const deleting = ref(false);
const saving = ref(false);
const savedCount = ref(0);
const loadError = ref('');

const isCompleted = computed(() => ['done', 'succeeded'].includes(task.value?.status ?? ''));
const canRetry = computed(() => Boolean(taskId.value && ['failed', 'cancelled'].includes(task.value?.status ?? '')));
const canCancel = computed(() => Boolean(taskId.value && ['pending', 'queued'].includes(task.value?.status ?? '')));
const canDelete = computed(() => Boolean(taskId.value && task.value?.status !== 'processing'));
const showRetrySection = computed(() => ['failed', 'cancelled'].includes(task.value?.status ?? ''));
const showProgress = computed(() => Boolean(task.value && !isCompleted.value && !showRetrySection.value));
const progressPercent = computed(() => Math.max(0, Math.min(100, Number(task.value?.progress ?? 0))));
const pageTitle = computed(() => (isCompleted.value ? configStore.config.result.title : configStore.config.status.title));
const resultImages = computed(() => collectImages(task.value));
const promptText = computed(() => task.value?.prompt?.trim() ?? '');
const resultSummary = computed(() =>
  resultImages.value.length
    ? `已生成 ${resultImages.value.length} 张结果图，可预览、保存、复制任务信息或分享给好友。`
    : '任务已完成，暂未返回可展示的结果图。'
);
const saveButtonText = computed(() => {
  if (saving.value) {
    return '保存中...';
  }

  if (savedCount.value > 0) {
    return `已保存 ${savedCount.value} 张，再次保存`;
  }

  return configStore.config.result.save_button_text;
});
const waitingTitle = computed(() => {
  if (task.value?.status === 'cancelled') {
    return '任务已取消';
  }
  if (task.value?.status === 'processing') {
    return '图片生成中';
  }
  if (task.value?.status === 'queued') {
    return '任务排队中';
  }
  return '等待生成';
});
const waitingDescription = computed(() =>
  task.value?.status === 'cancelled'
    ? '该任务已取消，可返回创作页重新提交。'
    : '任务完成后会在这里展示图片，并提供保存、分享和再来一张入口。'
);
const detailRows = computed(() => {
  const count = task.value?.generateCount ?? task.value?.count ?? resultImages.value.length;

  return [
    { label: '任务 ID', value: taskId.value || '-' },
    {
      label: '图片类型',
      value: task.value?.imageTypeName ?? String(task.value?.imageTypeId ?? '-')
    },
    { label: '生成数量', value: count ? `${count} 张` : '-' },
    { label: '结果图片', value: `${resultImages.value.length} 张` },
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

onShareAppMessage(() => {
  void recordAction('share', { imageCount: resultImages.value.length, source: 'system_share' });

  return {
    title: configStore.config.result.title,
    path: taskId.value ? `/pages/generate/status/index?id=${taskId.value}` : '/pages/home/index',
    imageUrl: resultImages.value[0]
  };
});

async function refresh() {
  if (!taskId.value) {
    loadError.value = '缺少任务 ID，无法加载任务详情';
    return;
  }

  loadError.value = '';
  loading.value = true;
  try {
    const result = await fetchGeneration(taskId.value);
    task.value = result.task;
    savedCount.value = 0;
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '任务加载失败';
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

function preview(url: string, index: number) {
  void recordAction('preview', { index, imageCount: resultImages.value.length });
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

  saving.value = true;
  try {
    let count = 0;
    for (const url of resultImages.value) {
      await saveImage(url);
      count += 1;
    }
    savedCount.value = count;
    await recordAction('save', { imageCount: count });
    uni.showToast({ title: `已保存 ${count} 张图片`, icon: 'success' });
  } catch {
    uni.showToast({ title: '保存失败，请检查相册权限', icon: 'none' });
  } finally {
    saving.value = false;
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

async function copyTaskInfo() {
  const content = taskInfoText();
  if (!content) {
    uni.showToast({ title: '暂无任务信息可复制', icon: 'none' });
    return;
  }

  await copyText(content, '任务信息已复制');
  await recordAction('copy_task', { imageCount: resultImages.value.length });
}

async function copyPrompt() {
  if (!promptText.value) {
    uni.showToast({ title: '暂无提示词可复制', icon: 'none' });
    return;
  }

  await copyText(promptText.value, '提示词已复制');
  await recordAction('copy_prompt', { promptLength: promptText.value.length });
}

function copyText(data: string, successTitle: string): Promise<void> {
  return new Promise((resolve, reject) => {
    uni.setClipboardData({
      data,
      success: () => {
        uni.showToast({ title: successTitle, icon: 'success' });
        resolve();
      },
      fail: (error) => {
        uni.showToast({ title: '复制失败，请稍后重试', icon: 'none' });
        reject(error);
      }
    });
  });
}

function taskInfoText(): string {
  if (!taskId.value) {
    return '';
  }

  return [
    `任务 ID：${taskId.value}`,
    `状态：${taskStatusText.value}`,
    `图片类型：${task.value?.imageTypeName ?? task.value?.imageTypeId ?? '-'}`,
    `生成数量：${task.value?.generateCount ?? task.value?.count ?? resultImages.value.length || '-'}`,
    `结果图片：${resultImages.value.length} 张`,
    `创建时间：${task.value?.createdAt ?? '-'}`
  ].join('\n');
}

function recordShareIntent() {
  void recordAction('share', { imageCount: resultImages.value.length, source: 'button_tap' });
}

async function recordAction(action: GenerationActionType, metadata: Record<string, unknown> = {}) {
  if (!taskId.value) {
    return;
  }

  const resultIndex = typeof metadata.index === 'number' ? metadata.index : undefined;
  try {
    await recordGenerationAction(taskId.value, {
      action,
      resultIndex,
      metadata: {
        status: task.value?.status,
        imageCount: resultImages.value.length,
        ...metadata
      }
    });
  } catch {
    // 动作记录不能阻断复制、分享、保存等用户操作。
  }
}

function regenerate() {
  const imageTypeId = task.value?.imageTypeId;
  void recordAction('regenerate', { imageTypeId });
  if (imageTypeId) {
    uni.setStorageSync(REGENERATE_CONTEXT_KEY, {
      imageTypeId,
      generateCount: task.value?.generateCount ?? task.value?.count ?? 1
    });
  }
  uni.switchTab({ url: '/pages/generate/upload/index' });
}

function goHistory() {
  uni.switchTab({ url: '/pages/history/index' });
}

function goSupport() {
  const subject = task.value?.status === 'cancelled' ? '任务取消问题' : '生成失败问题';
  const params = [
    ['category', 'generation'],
    ['relatedType', 'generation_task'],
    ['relatedId', taskId.value],
    ['subject', subject]
  ]
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

  uni.navigateTo({ url: `/pages/support/tickets/index?${params}` });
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
    uni.showToast({ title: '已提交重试任务', icon: 'success' });
    uni.redirectTo({ url: `/pages/generate/status/index?id=${nextTaskId}` });
  } catch {
    uni.showToast({ title: '重试失败，请稍后再试', icon: 'none' });
  } finally {
    retrying.value = false;
  }
}

function confirmAction(content: string): Promise<boolean> {
  return new Promise((resolve) => {
    uni.showModal({
      title: '确认操作',
      content,
      confirmText: '确认',
      cancelText: '再想想',
      success: (result) => resolve(result.confirm === true),
      fail: () => resolve(false)
    });
  });
}

async function cancelTask() {
  if (!canCancel.value) {
    uni.showToast({ title: '当前任务不能取消', icon: 'none' });
    return;
  }

  const confirmed = await confirmAction('取消排队任务后会退回本次消耗的钻石。');
  if (!confirmed) {
    return;
  }

  cancelling.value = true;
  try {
    const result = await cancelGeneration(taskId.value);
    task.value = result.task;
    uni.showToast({ title: '任务已取消', icon: 'success' });
  } catch {
    uni.showToast({ title: '取消失败，请稍后再试', icon: 'none' });
  } finally {
    cancelling.value = false;
  }
}

async function deleteTask() {
  if (!canDelete.value) {
    uni.showToast({ title: '生成中任务暂不能删除', icon: 'none' });
    return;
  }

  const confirmed = await confirmAction('删除后该任务将从历史记录中移除。');
  if (!confirmed) {
    return;
  }

  deleting.value = true;
  try {
    await deleteGeneration(taskId.value);
    uni.showToast({ title: '记录已删除', icon: 'success' });
    uni.switchTab({ url: '/pages/history/index' });
  } catch {
    uni.showToast({ title: '删除失败，请稍后再试', icon: 'none' });
  } finally {
    deleting.value = false;
  }
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.result-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24rpx;
}

.result-title {
  margin-bottom: 0;
}

.result-count {
  flex: 0 0 auto;
  padding: 8rpx 16rpx;
  border-radius: 16rpx;
  background: rgba(108, 92, 231, 0.1);
  color: $brand-primary;
  font-size: 24rpx;
  line-height: 36rpx;
  font-weight: 600;
}

.result-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24rpx;
}

.result-item {
  position: relative;
  overflow: hidden;
  border-radius: 32rpx;
  background: #edebff;
  box-shadow: $shadow-soft;
}

.result-image {
  display: block;
  width: 100%;
  height: 320rpx;
  background: #edebff;
}

.result-index {
  position: absolute;
  right: 12rpx;
  bottom: 12rpx;
  padding: 6rpx 12rpx;
  border-radius: 16rpx;
  background: rgba(51, 51, 51, 0.64);
  color: #ffffff;
  font-size: 22rpx;
  line-height: 32rpx;
}

.quick-action-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
}

.compact-action {
  min-height: 72rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
}

.prompt-box {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding: 24rpx;
  border-radius: 24rpx;
  background: rgba(108, 92, 231, 0.08);
}

.prompt-text {
  color: $text-title;
  font-size: 26rpx;
  line-height: 40rpx;
  word-break: break-all;
}

.danger-button {
  border-color: rgba(239, 68, 68, 0.36);
  color: $brand-danger;
}

.error-text {
  font-size: 24rpx;
  line-height: 36rpx;
  color: $brand-danger;
}

.progress-track {
  overflow: hidden;
  height: 12rpx;
  border-radius: 8rpx;
  background: rgba(108, 92, 231, 0.12);
}

.progress-bar {
  height: 100%;
  border-radius: 8rpx;
  background: $brand-gradient;
}

.state-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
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
