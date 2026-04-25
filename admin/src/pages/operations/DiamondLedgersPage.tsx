import { useEffect, useState } from 'react';

import { Descriptions, Drawer, Form, Input, Select, Space, Table, Typography, Button, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { fetchDiamondLedgers } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminDiamondLedger, AdminListQuery } from '@/types/operations';

import { createEmptyPage, formatDate, typeTag } from './tableHelpers';

export function DiamondLedgersPage(): JSX.Element {
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminDiamondLedger>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<AdminDiamondLedger | null>(null);

  const load = async (nextPage = 1): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchDiamondLedgers({ ...form.getFieldsValue(), page: nextPage }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载钻石流水失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <PageCard title="钻石流水" description="查看用户钻石变动审计记录。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="user_id" label="用户 ID">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <Select
              allowClear
              style={{ width: 160 }}
              options={[
                { label: '收入', value: 'credit' },
                { label: '支出', value: 'debit' }
              ]}
            />
          </Form.Item>
          <Form.Item name="source_type" label="来源">
            <Input allowClear placeholder="order / task / reward" style={{ width: 160 }} />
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
            { title: '用户', dataIndex: 'user_id' },
            { title: '类型', dataIndex: 'type', render: (value) => typeTag(value) },
            {
              title: '数量',
              dataIndex: 'amount',
              render: (value: number) => (
                <Typography.Text type={value >= 0 ? 'success' : 'danger'}>
                  {value >= 0 ? `+${value}` : value}
                </Typography.Text>
              )
            },
            { title: '变动后余额', dataIndex: 'balance_after', render: (value) => value ?? '-' },
            { title: '来源', dataIndex: 'source_type', render: (value) => value ?? '-' },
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

        <Drawer title="流水详情" open={Boolean(selected)} width={520} onClose={() => setSelected(null)}>
          {selected ? (
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="流水 ID">{selected.id}</Descriptions.Item>
              <Descriptions.Item label="用户 ID">{selected.user_id}</Descriptions.Item>
              <Descriptions.Item label="类型">{typeTag(selected.type)}</Descriptions.Item>
              <Descriptions.Item label="数量">{selected.amount}</Descriptions.Item>
              <Descriptions.Item label="变动后余额">{selected.balance_after ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="来源">{selected.source_type ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="来源 ID">{selected.source_id ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="操作人">{selected.operator_id ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="备注">{selected.remark ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="时间">{formatDate(selected.created_at)}</Descriptions.Item>
            </Descriptions>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
