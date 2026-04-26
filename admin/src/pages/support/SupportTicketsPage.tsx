import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { Alert, Button, Descriptions, Drawer, Form, Input, Select, Space, Table, Typography, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { fetchSupportTicket, fetchSupportTickets, updateSupportTicket } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, AdminSupportTicket, SupportTicketUpdatePayload } from '@/types/operations';

import {
  createEmptyPage,
  formatDate,
  getListQueryFromSearchParams,
  operationFilterPath,
  renderJsonBlock,
  renderTargetFilterLink,
  renderUserFilterLink,
  statusTag,
  typeTag
} from '../operations/tableHelpers';

const categoryOptions = [
  { label: '生成问题', value: 'generation' },
  { label: '支付问题', value: 'payment' },
  { label: '奖励问题', value: 'reward' },
  { label: '账号问题', value: 'account' },
  { label: '其他问题', value: 'other' }
];

const statusOptions = [
  { label: '待处理', value: 'open' },
  { label: '处理中', value: 'pending' },
  { label: '已解决', value: 'resolved' },
  { label: '已关闭', value: 'closed' }
];

const priorityOptions = [
  { label: '低', value: 'low' },
  { label: '普通', value: 'normal' },
  { label: '高', value: 'high' },
  { label: '紧急', value: 'urgent' }
];

const relatedTypeOptions = [
  { label: '生成任务', value: 'generation_task' },
  { label: '支付订单', value: 'payment_order' },
  { label: '钻石流水', value: 'diamond_ledger' },
  { label: '奖励记录', value: 'reward_record' },
  { label: '广告奖励', value: 'ad_reward_record' },
  { label: '其他', value: 'other' }
];

function optionLabel(options: Array<{ label: string; value: string }>, value?: string | null): string {
  return options.find((item) => item.value === value)?.label ?? value ?? '-';
}

function renderRelatedLink(ticket: AdminSupportTicket): JSX.Element | string {
  if (!ticket.related_id) {
    return '-';
  }

  if (ticket.related_type === 'diamond_ledger') {
    return (
      <Link to={operationFilterPath('/operations/diamond-ledgers', { keyword: ticket.related_id })}>
        {ticket.related_id}
      </Link>
    );
  }

  if (ticket.related_type === 'reward_record' || ticket.related_type === 'ad_reward_record') {
    return (
      <Link to={operationFilterPath('/operations/reward-records', { keyword: ticket.related_id })}>
        {ticket.related_id}
      </Link>
    );
  }

  return renderTargetFilterLink(ticket.related_type, ticket.related_id);
}

export function SupportTicketsPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [filterForm] = Form.useForm<AdminListQuery>();
  const [handleForm] = Form.useForm<SupportTicketUpdatePayload>();
  const [page, setPage] = useState<PaginatedData<AdminSupportTicket>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<AdminSupportTicket | null>(null);

  const getFilters = (): AdminListQuery => filterForm.getFieldsValue();

  const load = async (
    nextPage = 1,
    nextPageSize = page.per_page,
    filters: AdminListQuery = getFilters()
  ): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchSupportTickets({ ...filters, page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载工单失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const query = getListQueryFromSearchParams(searchParams);
    filterForm.setFieldsValue(query);
    void load(Number(query.page ?? 1), Number(query.per_page ?? page.per_page), query);
  }, [searchParams]);

  const openDetail = async (ticket: AdminSupportTicket): Promise<void> => {
    setSelected(ticket);
    handleForm.setFieldsValue({
      status: ticket.status as SupportTicketUpdatePayload['status'],
      priority: ticket.priority as SupportTicketUpdatePayload['priority'],
      admin_reply: ticket.admin_reply ?? '',
      admin_note: ticket.admin_note ?? ''
    });

    try {
      const detail = await fetchSupportTicket(ticket.id);
      setSelected(detail);
      handleForm.setFieldsValue({
        status: detail.status as SupportTicketUpdatePayload['status'],
        priority: detail.priority as SupportTicketUpdatePayload['priority'],
        admin_reply: detail.admin_reply ?? '',
        admin_note: detail.admin_note ?? ''
      });
    } catch (error) {
      message.warning(getApiErrorMessage(error, '工单详情刷新失败，已显示列表快照'));
    }
  };

  const resetFilters = (): void => {
    filterForm.resetFields();
    void load(1, page.per_page);
  };

  const saveTicket = async (): Promise<void> => {
    if (!selected) {
      return;
    }

    setSaving(true);
    try {
      const values = handleForm.getFieldsValue();
      const ticket = await updateSupportTicket(selected.id, values);
      setSelected(ticket);
      message.success('工单处理已保存');
      void load(page.current_page, page.per_page);
    } catch (error) {
      message.error(getApiErrorMessage(error, '保存工单处理失败'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="客服工单" description="承接小程序用户反馈，按用户、问题类型、关联对象和处理状态形成客服闭环。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Alert
          showIcon
          type="info"
          message="工单只保存问题上下文和客服回复，不暴露支付密钥、COS 密钥或 AI 配置。"
          description="客服可从关联对象跳转到订单、生成任务、流水、奖励记录继续排障；处理动作会写入后台操作日志。"
        />

        <Form form={filterForm} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="标题 / 内容 / 联系方式 / ID" style={{ width: 220 }} />
          </Form.Item>
          <Form.Item name="user_id" label="用户 ID">
            <Input allowClear style={{ width: 120 }} />
          </Form.Item>
          <Form.Item name="category" label="类型">
            <Select allowClear style={{ width: 130 }} options={categoryOptions} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select allowClear style={{ width: 130 }} options={statusOptions} />
          </Form.Item>
          <Form.Item name="priority" label="优先级">
            <Select allowClear style={{ width: 120 }} options={priorityOptions} />
          </Form.Item>
          <Form.Item name="related_type" label="关联类型">
            <Select allowClear style={{ width: 140 }} options={relatedTypeOptions} />
          </Form.Item>
          <Form.Item name="related_id" label="关联 ID">
            <Input allowClear style={{ width: 120 }} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">
              查询
            </Button>
            <Button onClick={resetFilters}>重置</Button>
          </Space>
        </Form>

        <Table
          loading={loading}
          rowKey="id"
          dataSource={page.data}
          pagination={{
            current: page.current_page,
            total: page.total,
            pageSize: page.per_page,
            showSizeChanger: true,
            onChange: (nextPage, nextPageSize) => void load(nextPage, nextPageSize)
          }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 90 },
            { title: '用户', dataIndex: 'user_id', render: (value) => renderUserFilterLink(value) },
            { title: '类型', dataIndex: 'category', render: (value) => optionLabel(categoryOptions, value) },
            { title: '主题', dataIndex: 'subject', ellipsis: true },
            { title: '状态', dataIndex: 'status', render: (value) => statusTag(value) },
            { title: '优先级', dataIndex: 'priority', render: (value) => typeTag(value) },
            {
              title: '关联对象',
              render: (_, record) =>
                record.related_type ? (
                  <Space size={4}>
                    {typeTag(record.related_type)}
                    {renderRelatedLink(record)}
                  </Space>
                ) : (
                  '-'
                )
            },
            { title: '时间', dataIndex: 'created_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => void openDetail(record)}>
                    处理
                  </Button>
                  <Link to={operationFilterPath('/support/troubleshooting', { user_id: record.user_id })}>
                    <Button size="small">排障</Button>
                  </Link>
                </Space>
              )
            }
          ]}
        />

        <Drawer
          title="工单处理"
          open={Boolean(selected)}
          width={720}
          onClose={() => setSelected(null)}
          extra={
            <Button type="primary" loading={saving} onClick={() => void saveTicket()}>
              保存处理
            </Button>
          }
        >
          {selected ? (
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label="工单 ID">{selected.id}</Descriptions.Item>
                <Descriptions.Item label="用户">{renderUserFilterLink(selected.user_id)}</Descriptions.Item>
                <Descriptions.Item label="类型">{optionLabel(categoryOptions, selected.category)}</Descriptions.Item>
                <Descriptions.Item label="主题">{selected.subject}</Descriptions.Item>
                <Descriptions.Item label="内容">
                  <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                    {selected.content}
                  </Typography.Paragraph>
                </Descriptions.Item>
                <Descriptions.Item label="联系方式">{selected.contact ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="关联对象">
                  {selected.related_type ? (
                    <Space>
                      {typeTag(selected.related_type)}
                      {renderRelatedLink(selected)}
                    </Space>
                  ) : (
                    '-'
                  )}
                </Descriptions.Item>
                <Descriptions.Item label="处理人">{selected.handler?.name ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="处理时间">{formatDate(selected.handled_at)}</Descriptions.Item>
                <Descriptions.Item label="关闭时间">{formatDate(selected.closed_at)}</Descriptions.Item>
              </Descriptions>

              <Form form={handleForm} layout="vertical">
                <Form.Item name="status" label="处理状态">
                  <Select options={statusOptions} />
                </Form.Item>
                <Form.Item name="priority" label="优先级">
                  <Select options={priorityOptions} />
                </Form.Item>
                <Form.Item name="admin_reply" label="给用户的回复">
                  <Input.TextArea rows={4} placeholder="例如：已为你重新排队生成，请在任务页查看最新结果。" />
                </Form.Item>
                <Form.Item name="admin_note" label="内部处理备注">
                  <Input.TextArea rows={4} placeholder="仅后台可见，用于记录排障过程、订单号、任务处理结论。" />
                </Form.Item>
              </Form>

              {renderJsonBlock('客户端上下文', selected.client_context)}
            </Space>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
