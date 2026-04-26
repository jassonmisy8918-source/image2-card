import { Space, Tag, Typography } from 'antd';
import { Link } from 'react-router-dom';

import type { PaginatedData } from '@/types/api';
import type { AdminListQuery } from '@/types/operations';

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

export function buildExportFileName(prefix: string): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `${prefix}-${stamp}.csv`;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function stringifyJson(value: unknown): string {
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }

  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

export async function copyJsonToClipboard(value: unknown): Promise<void> {
  const text = stringifyJson(value);

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Some browsers expose navigator.clipboard but reject it on non-HTTPS origins.
    }
  }

  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-9999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();

  const copied = document.execCommand('copy');
  textArea.remove();

  if (!copied) {
    throw new Error('复制失败');
  }
}

const successStatuses = new Set(['paid', 'done', 'succeeded', 'granted', 'enabled', 'active', 'success']);
const warningStatuses = new Set(['pending', 'queued', 'processing', 'created', 'notpay', 'userpaying', 'refunding', 'refund_pending', 'open']);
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
  generation_task: '生成任务',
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

const queryKeys: Array<keyof AdminListQuery> = [
  'page',
  'per_page',
  'keyword',
  'status',
  'type',
  'payment_channel',
  'user_id',
  'package_id',
  'image_type_id',
  'source_type',
  'source_id',
  'target_type',
  'target_id',
  'provider_id',
  'category',
  'priority',
  'related_type',
  'related_id',
  'date_from',
  'date_to'
];

export function getListQueryFromSearchParams(searchParams: URLSearchParams): AdminListQuery {
  const query: AdminListQuery = {};

  for (const key of queryKeys) {
    const value = searchParams.get(key);
    if (value) {
      query[key] = value;
    }
  }

  return query;
}

export function operationFilterPath(path: string, params: AdminListQuery): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  return query ? `${path}?${query}` : path;
}

export function renderFilterLink(
  value: number | string | null | undefined,
  path: string,
  params: AdminListQuery,
  label?: string
): JSX.Element | string {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  return <Link to={operationFilterPath(path, params)}>{label ?? value}</Link>;
}

export function renderUserFilterLink(value: number | string | null | undefined): JSX.Element | string {
  return renderFilterLink(value, '/operations/users', { keyword: value ?? undefined });
}

export function renderOrderFilterLink(value: number | string | null | undefined): JSX.Element | string {
  return renderFilterLink(value, '/operations/orders', { keyword: value ?? undefined });
}

export function renderTaskFilterLink(value: number | string | null | undefined): JSX.Element | string {
  return renderFilterLink(value, '/operations/generation-tasks', { keyword: value ?? undefined });
}

export function renderSourceFilterLink(
  sourceType: string | null | undefined,
  sourceId: number | string | null | undefined
): JSX.Element | string {
  if (sourceId === undefined || sourceId === null || sourceId === '') {
    return '-';
  }

  if (sourceType === 'payment_order') {
    return renderOrderFilterLink(sourceId);
  }

  if (sourceType === 'generation' || sourceType === 'generation_task') {
    return renderTaskFilterLink(sourceId);
  }

  return renderFilterLink(sourceId, '/operations/reward-records', {
    source_type: sourceType ?? undefined,
    source_id: sourceId
  });
}

export function renderTargetFilterLink(
  targetType: string | null | undefined,
  targetId: number | string | null | undefined
): JSX.Element | string {
  if (targetId === undefined || targetId === null || targetId === '') {
    return '-';
  }

  if (targetType === 'user') {
    return renderUserFilterLink(targetId);
  }

  if (targetType === 'payment_order') {
    return renderOrderFilterLink(targetId);
  }

  if (targetType === 'generation_task') {
    return renderTaskFilterLink(targetId);
  }

  return renderFilterLink(targetId, '/operations/admin-operation-logs', {
    target_type: targetType ?? undefined,
    target_id: targetId
  });
}

export function renderJsonPreview(value: unknown, emptyText = '-'): JSX.Element {
  if (value === undefined || value === null || value === '') {
    return <Typography.Text type="secondary">{emptyText}</Typography.Text>;
  }

  const text = stringifyJson(value);

  return (
    <Typography.Paragraph
      copyable={{ text }}
      style={{
        fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace',
        marginBottom: 0,
        maxWidth: 720,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word'
      }}
      ellipsis={{ rows: 8, expandable: true }}
    >
      {text}
    </Typography.Paragraph>
  );
}

export function renderJsonBlock(title: string, value: unknown, emptyText = '暂无数据'): JSX.Element {
  return (
    <Space direction="vertical" size={6} style={{ width: '100%' }}>
      <Typography.Text strong>{title}</Typography.Text>
      {renderJsonPreview(value, emptyText)}
    </Space>
  );
}
