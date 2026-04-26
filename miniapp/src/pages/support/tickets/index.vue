<template>
  <view class="page support-page">
    <view class="page-hero support-hero">
      <text class="page-title">问题反馈</text>
      <text class="page-subtitle">生成、支付、奖励或账号异常都可以提交给客服处理。</text>
    </view>

    <view class="section card stack-lg">
      <view class="row-between">
        <text class="title-sm">提交工单</text>
        <text class="status-pill status-pill--warning">客服处理</text>
      </view>

      <view class="field-group">
        <text class="field-label">问题类型</text>
        <view class="chip-row">
          <view
            v-for="item in categoryOptions"
            :key="item.value"
            :class="['select-chip', form.category === item.value ? 'select-chip--active' : '']"
            @tap="form.category = item.value"
          >
            {{ item.label }}
          </view>
        </view>
      </view>

      <view class="field-group">
        <text class="field-label">问题标题</text>
        <input v-model="form.subject" class="field-box" maxlength="120" placeholder="例如：生成失败但钻石已扣" />
      </view>

      <view class="field-group">
        <text class="field-label">问题描述</text>
        <textarea
          v-model="form.content"
          class="field-box ticket-textarea"
          maxlength="2000"
          placeholder="请说明发生时间、操作步骤、订单号或任务 ID，便于客服定位。"
        />
      </view>

      <view class="field-group">
        <text class="field-label">联系方式（选填）</text>
        <input v-model="form.contact" class="field-box" maxlength="120" placeholder="微信号 / 手机号 / 备注联系方式" />
      </view>

      <view class="field-group">
        <text class="field-label">关联对象（选填）</text>
        <view class="chip-row">
          <view
            v-for="item in relatedTypeOptions"
            :key="item.value"
            :class="['select-chip', form.relatedType === item.value ? 'select-chip--active' : '']"
            @tap="form.relatedType = item.value"
          >
            {{ item.label }}
          </view>
        </view>
        <input v-model="relatedIdInput" class="field-box related-id-input" type="number" placeholder="关联 ID，例如任务 ID 或订单 ID" />
      </view>

      <button class="primary-button" :loading="submitting" :disabled="submitting" @tap="submitTicket">提交反馈</button>
    </view>

    <view class="section">
      <view class="row-between section-heading">
        <text class="section-title">我的工单</text>
        <button class="secondary-button compact-button" :loading="loading" @tap="loadTickets">刷新</button>
      </view>

      <view v-if="loading" class="empty-state">工单加载中...</view>
      <view v-else-if="!tickets.length" class="empty-state">暂无工单，遇到问题可先提交反馈。</view>
      <view v-else class="stack">
        <view v-for="ticket in tickets" :key="ticket.id" class="ticket-card card">
          <view class="row-between">
            <text class="title-sm">{{ ticket.subject }}</text>
            <text :class="['status-pill', statusClass(ticket.status)]">{{ statusText(ticket.status) }}</text>
          </view>
          <text class="meta-text">{{ categoryText(ticket.category) }} · {{ ticket.createdAt || '-' }}</text>
          <text class="ticket-content">{{ ticket.content }}</text>
          <view v-if="ticket.relatedId" class="support-meta-row">
            <text class="meta-text">{{ relatedTypeText(ticket.relatedType) }}：{{ ticket.relatedId }}</text>
          </view>
          <view v-if="ticket.adminReply" class="reply-box">
            <text class="field-label">客服回复</text>
            <text class="meta-text">{{ ticket.adminReply }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app';
import { onMounted, reactive, ref } from 'vue';

import { createSupportTicket, fetchSupportTickets } from '@/api';
import type { SupportTicket, SupportTicketCategory, SupportTicketPayload, SupportTicketRelatedType, SupportTicketStatus } from '@/types';

const categoryOptions: Array<{ label: string; value: SupportTicketCategory }> = [
  { label: '生成问题', value: 'generation' },
  { label: '支付问题', value: 'payment' },
  { label: '奖励问题', value: 'reward' },
  { label: '账号问题', value: 'account' },
  { label: '其他', value: 'other' }
];

const relatedTypeOptions: Array<{ label: string; value: SupportTicketRelatedType }> = [
  { label: '生成任务', value: 'generation_task' },
  { label: '支付订单', value: 'payment_order' },
  { label: '钻石流水', value: 'diamond_ledger' },
  { label: '奖励记录', value: 'reward_record' },
  { label: '广告奖励', value: 'ad_reward_record' },
  { label: '其他', value: 'other' }
];

const form = reactive<SupportTicketPayload>({
  category: 'generation',
  subject: '',
  content: '',
  contact: '',
  relatedType: 'generation_task',
  clientContext: {
    page: 'support_tickets'
  }
});
const relatedIdInput = ref('');
const tickets = ref<SupportTicket[]>([]);
const loading = ref(false);
const submitting = ref(false);

onLoad((query) => {
  const category = readQueryValue(query?.category) as SupportTicketCategory | '';
  const relatedType = readQueryValue(query?.relatedType ?? query?.related_type) as SupportTicketRelatedType | '';
  const relatedId = readQueryValue(query?.relatedId ?? query?.related_id);
  const subject = readQueryValue(query?.subject);

  if (categoryOptions.some((item) => item.value === category)) {
    form.category = category;
  }

  if (relatedTypeOptions.some((item) => item.value === relatedType)) {
    form.relatedType = relatedType;
  }

  if (relatedId) {
    relatedIdInput.value = relatedId;
  }

  if (subject) {
    form.subject = subject;
  }
});

onMounted(() => {
  void loadTickets();
});

async function loadTickets() {
  loading.value = true;
  try {
    tickets.value = (await fetchSupportTickets()).items;
  } catch {
    tickets.value = [];
    uni.showToast({ title: '工单加载失败', icon: 'none' });
  } finally {
    loading.value = false;
  }
}

async function submitTicket() {
  const subject = form.subject.trim();
  const content = form.content.trim();

  if (!subject) {
    uni.showToast({ title: '请填写问题标题', icon: 'none' });
    return;
  }

  if (content.length < 6) {
    uni.showToast({ title: '请补充问题描述', icon: 'none' });
    return;
  }

  submitting.value = true;
  try {
    await createSupportTicket({
      ...form,
      subject,
      content,
      contact: form.contact?.trim(),
      relatedId: relatedIdInput.value ? Number(relatedIdInput.value) : undefined,
      clientContext: {
        page: 'support_tickets',
        scene: 'manual_feedback',
        relatedType: form.relatedType,
        relatedId: relatedIdInput.value ? Number(relatedIdInput.value) : undefined
      }
    });
    uni.showToast({ title: '反馈已提交', icon: 'success' });
    form.subject = '';
    form.content = '';
    form.contact = '';
    relatedIdInput.value = '';
    await loadTickets();
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : '提交失败', icon: 'none' });
  } finally {
    submitting.value = false;
  }
}

function readQueryValue(value: unknown): string {
  if (Array.isArray(value)) {
    return String(value[0] ?? '');
  }

  return value == null ? '' : decodeURIComponent(String(value));
}

function categoryText(category?: SupportTicketCategory): string {
  return categoryOptions.find((item) => item.value === category)?.label ?? '其他';
}

function relatedTypeText(type?: SupportTicketRelatedType | null): string {
  return relatedTypeOptions.find((item) => item.value === type)?.label ?? '关联对象';
}

function statusText(status?: SupportTicketStatus): string {
  const map: Record<SupportTicketStatus, string> = {
    open: '待处理',
    pending: '处理中',
    resolved: '已解决',
    closed: '已关闭'
  };

  return status ? map[status] : '待处理';
}

function statusClass(status?: SupportTicketStatus): string {
  if (status === 'resolved') {
    return 'status-pill--success';
  }

  if (status === 'closed') {
    return 'status-pill--danger';
  }

  return 'status-pill--warning';
}
</script>

<style scoped lang="scss">
@import '../../../../uni.scss';

.support-page {
  padding-bottom: 64rpx;
}

.support-hero {
  min-height: 220rpx;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.ticket-textarea {
  height: 240rpx;
}

.related-id-input {
  margin-top: 16rpx;
}

.select-chip {
  padding: 12rpx 20rpx;
  border: 2rpx solid transparent;
  border-radius: 16rpx;
  background: rgba(108, 92, 231, 0.08);
  color: $brand-primary;
  font-size: 24rpx;
  line-height: 36rpx;
}

.select-chip--active {
  border-color: $brand-primary;
  background: rgba(108, 92, 231, 0.16);
  font-weight: 600;
}

.section-heading {
  margin-bottom: 24rpx;
}

.section-heading .section-title {
  margin-bottom: 0;
}

.ticket-card {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.ticket-content {
  color: $text-body;
  font-size: 28rpx;
  line-height: 44rpx;
}

.support-meta-row {
  padding: 16rpx 20rpx;
  border-radius: 16rpx;
  background: #f7f8fa;
}

.reply-box {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding: 20rpx;
  border-radius: 16rpx;
  background: rgba(108, 92, 231, 0.08);
}
</style>
