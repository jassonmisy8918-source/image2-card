<template>
  <view class="empty-state">
    <text>{{ text }}</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  text: string;
}>();
</script>

