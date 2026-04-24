<template>
  <view class="page">
    <view class="page-hero">
      <text class="page-title">Generate</text>
      <text class="page-subtitle">Upload source image, select type, then submit a queued task.</text>
    </view>

    <view class="section stack">
      <view class="card stack">
        <text class="field-label">Image type ID</text>
        <input v-model="imageTypeId" class="field-box" placeholder="Required image type ID" />
        <button class="secondary-button" @tap="chooseSource">Choose image</button>
        <text class="meta-text">{{ sourcePath || 'No image selected' }}</text>
        <button class="primary-button" :loading="loading" @tap="submitGeneration">Submit generation</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';

import { createGeneration, uploadImage } from '@/api';
import { readUploadId } from '@/api/normalize';

const imageTypeId = ref('');
const sourcePath = ref('');
const uploadId = ref<string | null>(null);
const loading = ref(false);

onLoad((query) => {
  imageTypeId.value =
    typeof query?.imageTypeId === 'string'
      ? query.imageTypeId
      : typeof query?.image_type_id === 'string'
        ? query.image_type_id
        : '';
});

async function chooseSource() {
  const result = await uni.chooseImage({ count: 1, sourceType: ['album', 'camera'] });
  sourcePath.value = result.tempFilePaths[0] ?? '';
}

async function submitGeneration() {
  if (!imageTypeId.value) {
    uni.showToast({ title: 'Missing type', icon: 'none' });
    return;
  }

  loading.value = true;
  try {
    if (sourcePath.value && !uploadId.value) {
      const upload = await uploadImage(sourcePath.value);
      uploadId.value = readUploadId(upload) ?? null;
    }

    const result = await createGeneration({
      image_type_id: Number(imageTypeId.value),
      upload_id: uploadId.value ? Number(uploadId.value) : undefined
    });
    uni.navigateTo({ url: `/pages/generate/status/index?id=${result.task.id}` });
  } finally {
    loading.value = false;
  }
}
</script>
