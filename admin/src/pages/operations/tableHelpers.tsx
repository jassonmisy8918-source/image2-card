import { Tag, Typography } from 'antd';

import type { PaginatedData } from '@/types/api';

export function createEmptyPage<T>(): PaginatedData<T> {
  return {
    current_page: 1,
    data: [],
    first_page_url: '',
    from: null,
    last_page: 1,
    last_page_url: '',
    links: [],
    next_page_url: null,
    path: '',
    per_page: 50,
    prev_page_url: null,
    to: null,
    total: 0
  };
}

const successStatuses = new Set(['paid', 'done', 'succeeded', 'granted', 'enabled', 'active', 'success']);
const warningStatuses = new Set(['pending', 'queued', 'processing', 'created', 'notpay', 'userpaying', 'refunding', 'refund_pending']);
const dangerStatuses = new Set(['failed', 'cancelled', 'closed', 'revoked', 'payerror', 'abnormal', 'refunded', 'disabled', 'error', 'timeout', 'refund_failed']);

const statusText: Record<string, string> = {
  active: '正常',
  abnormal: '退款异常',
  cancelled: '已取消',
  closed: '已关闭',
  created: '已创建',
  disabled: '已禁用',
  done: '已完成',
  enabled: '已启用',
  error: '错误',
  failed: '失败',
  granted: '已发放',
  paid: '已支付',
  pending: '待处理',
  notpay: '未支付',
  payerror: '支付失败',
  processing: '处理中',
  queued: '排队中',
  refunded: '已退款',
  revoked: '已撤销',
  refund_failed: '退款异常',
  refund_pending: '退款中',
  refunding: '退款中',
  success: '成功',
  succeeded: '已完成',
  timeout: '超时',
  userpaying: '用户支付中'
};

const typeText: Record<string, string> = {
  ad: '广告奖励',
  ad_reward_record: '广告记录',
  credit: '收入',
  debit: '支出',
  first_generation: '首次生成',
  first_recharge: '首次充值',
  generation: '生成消费',
  invite: '邀请奖励',
  invite_relation: '邀请关系',
  manual: '人工调整',
  payment_order: '充值订单',
  recharge: '充值到账',
  refund: '退款',
  register: '注册奖励',
  registration: '注册奖励',
  reward: '奖励'
};

export function statusTag(status?: string | null): JSX.Element {
  const value = status || '-';
  const normalized = value.toLowerCase();
  const color = successStatuses.has(normalized)
    ? 'success'
    : warningStatuses.has(normalized)
      ? 'warning'
      : dangerStatuses.has(normalized)
        ? 'error'
        : 'default';

  return <Tag color={color}>{statusText[normalized] ?? value}</Tag>;
}

export function typeTag(type?: string | null): JSX.Element {
  const value = type || '-';
  return <Tag>{typeText[value.toLowerCase()] ?? value}</Tag>;
}

export function formatCents(cents?: number | null): string {
  return `¥${((cents ?? 0) / 100).toFixed(2)}`;
}

export function formatDate(value?: string | null): string {
  return value || '-';
}

export function renderJsonPreview(value: unknown, emptyText = '-'): JSX.Element {
  if (value === undefined || value === null || value === '') {
    return <Typography.Text type="secondary">{emptyText}</Typography.Text>;
  }

  return (
    <Typography.Paragraph style={{ maxWidth: 620, marginBottom: 0 }} ellipsis={{ rows: 6, expandable: true }}>
      {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
    </Typography.Paragraph>
  );
}
