import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, Space, Table, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { fetchAdminOperationLogs } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, AdminOperationLog } from '@/types/operations';

import { createEmptyPage, formatDate, renderJsonPreview, typeTag } from './tableHelpers';

export function AdminOperationLogsPage(): JSX.Element {
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminOperationLog>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<AdminOperationLog | null>(null);

  const load = async (nextPage = 1): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchAdminOperationLogs({ ...form.getFieldsValue(), page: nextPage }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载管理员操作日志失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <PageCard title="操作日志" description="查看后台配置、订单、任务、用户和资产类操作的审计记录。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="操作 / 目标 / IP" />
          </Form.Item>
          <Form.Item name="type" label="目标类型">
            <Input allowClear placeholder="payment_order / config" style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="date_from" label="开始日期">
            <Input allowClear placeholder="YYYY-MM-DD" style={{ width: 140 }} />
          </Form.Item>
          <Form.Item name="date_to" label="结束日期">
            <Input allowClear placeholder="YYYY-MM-DD" style={{ width: 140 }} />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            查询
          </Button>
        </Form>

        <Table
          loading={loading}
          rowKey="id"
          dataSource={page.data}
          pagination={{
            current: page.current_page,
            total: page.total,
            pageSize: page.per_page,
            onChange: (nextPage) => void load(nextPage)
          }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 90 },
            { title: '管理员', dataIndex: 'admin_user_id', render: (value) => value ?? '-' },
            { title: '操作', dataIndex: 'action', ellipsis: true },
            { title: '目标类型', dataIndex: 'target_type', render: (value) => typeTag(value) },
            { title: '目标 ID', dataIndex: 'target_id', render: (value) => value ?? '-' },
            { title: 'IP', dataIndex: 'ip', render: (value) => value ?? '-' },
            { title: '时间', dataIndex: 'created_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Button size="small" onClick={() => setSelected(record)}>
                  详情
                </Button>
              )
            }
          ]}
        />

        <Drawer title="操作日志详情" open={Boolean(selected)} width={720} onClose={() => setSelected(null)}>
          {selected ? (
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label="日志 ID">{selected.id}</Descriptions.Item>
                <Descriptions.Item label="管理员 ID">{selected.admin_user_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="操作">{selected.action}</Descriptions.Item>
                <Descriptions.Item label="目标类型">{selected.target_type ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="目标 ID">{selected.target_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="IP">{selected.ip ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="时间">{formatDate(selected.created_at)}</Descriptions.Item>
              </Descriptions>
              {renderJsonPreview(selected.payload)}
            </Space>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
