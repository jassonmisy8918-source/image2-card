<template>
  <view class="page create-page">
    <view class="page-hero">
      <text class="page-title">{{ createText.title }}</text>
      <text class="page-subtitle">{{ createText.subtitle }}</text>
    </view>

    <view class="section stack-lg">
      <view class="upload-box" @tap="chooseSource">
        <image v-if="sourcePath" class="source-image" :src="sourcePath" mode="aspectFill" />
        <view v-else class="upload-placeholder">
          <text class="upload-plus">+</text>
          <text class="meta-text">{{ createText.uploadText }}</text>
        </view>
      </view>

      <view class="card stack">
        <text class="field-label">{{ createText.templateLabel }}</text>
        <view v-if="selectedType" class="selected-template">
          <view class="selected-cover">{{ selectedType.name.slice(0, 2) }}</view>
          <view class="stack">
            <text class="title-sm">{{ selectedType.name }}</text>
            <text class="meta-text">{{ selectedType.description || selectedType.summary || createText.templateHint }}</text>
            <text class="price-text">💎 {{ unitCost }}</text>
          </view>
        </view>
        <view v-else class="template-picker" @tap="goCategory">
          <text class="title-sm">{{ createText.templatePlaceholder }}</text>
          <text class="meta-text">{{ createText.templateHint }}</text>
        </view>
        <text v-if="templateLoadError" class="error-text">{{ templateLoadError }}</text>
        <input v-model="imageTypeId" class="field-box" :placeholder="createText.templateIdPlaceholder" @blur="loadSelectedType" />
      </view>

      <view class="card stack">
        <text class="field-label">{{ createText.countLabel }}</text>
        <view class="count-row">
          <view
            v-for="count in generateCounts"
            :key="count"
            :class="['count-tag', { 'count-tag--active': generateCount === count }]"
            @tap="generateCount = count"
          >
            <text>{{ count }}张</text>
          </view>
        </view>
        <text class="price-text">{{ createText.pricePrefix }} 💎 {{ totalCost }}</text>
      </view>

      <view class="card stack rule-card">
        <view class="row-between">
          <text class="title-sm">{{ createText.rulesTitle }}</text>
          <text class="status-pill status-pill--warning">后端配置</text>
        </view>
        <template v-if="selectedType">
          <text class="meta-text">{{ selectedType.description || selectedType.summary || createText.templateHint }}</text>
          <text class="meta-text">单价 {{ unitCost }} {{ configStore.diamondUnit }}，当前数量 {{ generateCount }} 张</text>
        </template>
        <text v-else class="meta-text">{{ createText.selectedTemplateEmptyText }}</text>
        <text class="meta-text">{{ createText.dailyLimitText }}</text>
      </view>
    </view>

    <view class="fixed-bottom-action">
      <button class="primary-button" :loading="loading" @tap="submitGeneration">{{ createText.submitText }}</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';

import { createGeneration, fetchImageType, uploadImage } from '@/api';
import { readUploadId } from '@/api/normalize';
import { CREATE_CONTEXT_KEY, REGENERATE_CONTEXT_KEY } from '@/constants/storage';
import { useConfigStore } from '@/stores';
import type { ImageType } from '@/types';

const configStore = useConfigStore();
const createText = computed(() => ({
  title: configStore.config.create.title,
  subtitle: configStore.config.create.subtitle,
  uploadText: configStore.config.create.upload_text,
  templateLabel: configStore.config.create.template_label,
  templatePlaceholder: configStore.config.create.template_placeholder,
  templateHint: configStore.config.create.template_hint,
  templateIdPlaceholder: configStore.config.create.template_id_placeholder,
  countLabel: configStore.config.create.count_label,
  pricePrefix: configStore.config.create.price_prefix,
  rulesTitle: configStore.config.create.rules_title,
  dailyLimitText: configStore.config.create.daily_limit_text,
  selectedTemplateEmptyText: configStore.config.create.selected_template_empty_text,
  templateLoadErrorText: configStore.config.create.template_load_error_text,
  submitText: configStore.config.create.submit_text,
  missingTemplateToast: configStore.config.create.missing_template_toast,
  missingUploadToast: configStore.config.create.missing_upload_toast
}));
const imageTypeId = ref('');
const selectedType = ref<ImageType | null>(null);
const sourcePath = ref('');
const uploadId = ref<string | null>(null);
const loading = ref(false);
const templateLoadError = ref('');
const generateCounts = [1, 2, 4];
const generateCount = ref(1);

const unitCost = computed(() => Number(selectedType.value?.priceDiamonds ?? 0));
const totalCost = computed(() => unitCost.value * generateCount.value);

onLoad(async (query) => {
  void configStore.loadConfig();

  imageTypeId.value =
    typeof query?.imageTypeId === 'string'
      ? query.imageTypeId
      : '';
  const queryCount = typeof query?.count === 'string' ? Number(query.count) : 0;
  if (generateCounts.includes(queryCount)) {
    generateCount.value = queryCount;
  }

  await loadSelectedType();
});

onShow(() => {
  void applyStoredContexts();
});

async function applyStoredContexts() {
  await applyCreateContext();
  await applyRegenerateContext();
}

async function applyCreateContext() {
  const context = uni.getStorageSync(CREATE_CONTEXT_KEY) as { imageTypeId?: string; generateCount?: number } | '';
  if (!context || typeof context !== 'object') {
    return;
  }

  uni.removeStorageSync(CREATE_CONTEXT_KEY);
  if (context.imageTypeId) {
    imageTypeId.value = String(context.imageTypeId);
  }
  if (context.generateCount && generateCounts.includes(context.generateCount)) {
    generateCount.value = context.generateCount;
  }
  await loadSelectedType();
}

async function applyRegenerateContext() {
  const context = uni.getStorageSync(REGENERATE_CONTEXT_KEY) as { imageTypeId?: string; generateCount?: number } | '';
  if (!context || typeof context !== 'object') {
    return;
  }

  uni.removeStorageSync(REGENERATE_CONTEXT_KEY);
  if (context.imageTypeId) {
    imageTypeId.value = String(context.imageTypeId);
  }
  if (context.generateCount && generateCounts.includes(context.generateCount)) {
    generateCount.value = context.generateCount;
  }
  await loadSelectedType();
}

async function loadSelectedType() {
  if (!imageTypeId.value) {
    selectedType.value = null;
    templateLoadError.value = '';
    return;
  }

  try {
    selectedType.value = await fetchImageType(imageTypeId.value);
    templateLoadError.value = '';
  } catch (error) {
    selectedType.value = null;
    templateLoadError.value = error instanceof Error ? error.message : createText.value.templateLoadErrorText;
  }
}

async function chooseSource() {
  const result = await uni.chooseImage({ count: 1, sourceType: ['album', 'camera'] });
  sourcePath.value = result.tempFilePaths[0] ?? '';
  uploadId.value = null;
}

async function submitGeneration() {
  if (!imageTypeId.value) {
    uni.showToast({ title: createText.value.missingTemplateToast, icon: 'none' });
    return;
  }

  if (!sourcePath.value) {
    uni.showToast({ title: createText.value.missingUploadToast, icon: 'none' });
    return;
  }

  loading.value = true;
  try {
    if (!uploadId.value) {
      const upload = await uploadImage(sourcePath.value);
      uploadId.value = readUploadId(upload) ?? null;
    }

    const result = await createGeneration({
      image_type_id: coercePayloadId(imageTypeId.value),
      upload_id: uploadId.value ? coercePayloadId(uploadId.value) : undefined,
      input_params: {
        count: generateCount.value
      }
    });
    uni.navigateTo({ url: `/pages/generate/status/index?id=${result.task.id}` });
  } catch {
    uni.showToast({ title: '生成提交失败，请稍后重试', icon: 'none' });
  } finally {
    loading.value = false;
  }
}

function goCategory() {
  uni.switchTab({ url: '/pages/category/index' });
}

function coercePayloadId(value: string): string | number {
  return /^\d+$/.test(value) ? Number(value) : value;
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.create-page {
  padding-bottom: 144rpx;
}

.upload-box {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 440rpx;
  overflow: hidden;
  border: 2rpx solid $border-color;
  border-radius: 40rpx;
  background: #ffffff;
  box-shadow: $shadow-soft;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
}

.upload-plus {
  font-size: 64rpx;
  line-height: 72rpx;
  color: $brand-primary;
}

.source-image {
  width: 100%;
  height: 440rpx;
}

.selected-template {
  display: grid;
  grid-template-columns: 128rpx minmax(0, 1fr);
  gap: 24rpx;
}

.selected-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 128rpx;
  height: 128rpx;
  border-radius: 24rpx;
  background: #edebff;
  color: $brand-primary;
  font-weight: 600;
}

.template-picker {
  padding: 24rpx;
  border-radius: 24rpx;
  background: #f8f7ff;
}

.count-row {
  display: flex;
  gap: 24rpx;
}

.count-tag {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 116rpx;
  min-height: 64rpx;
  border: 2rpx solid $border-color;
  border-radius: 16rpx;
  background: #ffffff;
  color: $text-body;
  font-size: 26rpx;
}

.count-tag--active {
  border-color: $brand-primary;
  background: rgba(108, 92, 231, 0.1);
  color: $brand-primary;
}

.rule-card {
  margin-bottom: 16rpx;
}

.error-text {
  color: $brand-danger;
  font-size: 24rpx;
  line-height: 36rpx;
}
</style>
