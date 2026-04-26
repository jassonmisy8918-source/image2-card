import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, Select, Space, Table, Typography, message } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import { exportDiamondLedgers, fetchDiamondLedgers } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminDiamondLedger, AdminListQuery } from '@/types/operations';

import {
  buildExportFileName,
  copyJsonToClipboard,
  createEmptyPage,
  downloadBlob,
  formatDate,
  getListQueryFromSearchParams,
  renderSourceFilterLink,
  renderUserFilterLink,
  typeTag
} from './tableHelpers';

export function DiamondLedgersPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminDiamondLedger>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<AdminDiamondLedger | null>(null);

  const getFilters = (): AdminListQuery => form.getFieldsValue();

  const load = async (
    nextPage = 1,
    nextPageSize = page.per_page,
    filters: AdminListQuery = getFilters()
  ): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchDiamondLedgers({ ...filters, page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载钻石流水失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const query = getListQueryFromSearchParams(searchParams);
    form.setFieldsValue(query);
    void load(Number(query.page ?? 1), Number(query.per_page ?? page.per_page), query);
  }, [searchParams]);

  const resetFilters = (): void => {
    form.resetFields();
    void load(1, page.per_page);
  };

  const exportCurrentFilters = async (): Promise<void> => {
    setExporting(true);
    try {
      const blob = await exportDiamondLedgers(getFilters());
      downloadBlob(blob, buildExportFileName('diamond-ledgers'));
      message.success('钻石流水导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出钻石流水失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const copyRecordJson = async (record: AdminDiamondLedger): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制钻石流水 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制钻石流水 JSON 失败'));
    }
  };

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
            <Select
              allowClear
              style={{ width: 180 }}
              options={[
                { label: '充值订单', value: 'payment_order' },
                { label: '充值到账', value: 'recharge' },
                { label: '生成消费', value: 'generation' },
                { label: '奖励', value: 'reward' },
                { label: '退款', value: 'refund' },
                { label: '人工调整', value: 'manual' }
              ]}
            />
          </Form.Item>
          <Form.Item name="source_id" label="来源 ID">
            <Input allowClear style={{ width: 120 }} />
          </Form.Item>
          <Form.Item name="date_from" label="开始日期">
            <Input allowClear placeholder="YYYY-MM-DD" style={{ width: 140 }} />
          </Form.Item>
          <Form.Item name="date_to" label="结束日期">
            <Input allowClear placeholder="YYYY-MM-DD" style={{ width: 140 }} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">
              查询
            </Button>
            <Button onClick={resetFilters}>重置</Button>
            <Button loading={exporting} onClick={() => void exportCurrentFilters()}>
              导出当前筛选
            </Button>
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
            { title: '变动前余额', dataIndex: 'balance_before', render: (value) => value ?? '-' },
            { title: '变动后余额', dataIndex: 'balance_after', render: (value) => value ?? '-' },
            { title: '来源', dataIndex: 'source_type', render: (value) => (value ? typeTag(value) : '-') },
            {
              title: '来源 ID',
              dataIndex: 'source_id',
              render: (value, record) => renderSourceFilterLink(record.source_type, value)
            },
            { title: '时间', dataIndex: 'created_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => setSelected(record)}>
                    详情
                  </Button>
                  <Button size="small" onClick={() => void copyRecordJson(record)}>
                    复制 JSON
                  </Button>
                </Space>
              )
            }
          ]}
        />

        <Drawer
          title="流水详情"
          open={Boolean(selected)}
          width={560}
          onClose={() => setSelected(null)}
          extra={selected ? <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button> : null}
        >
          {selected ? (
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="流水 ID">{selected.id}</Descriptions.Item>
              <Descriptions.Item label="用户 ID">{renderUserFilterLink(selected.user_id)}</Descriptions.Item>
              <Descriptions.Item label="类型">{typeTag(selected.type)}</Descriptions.Item>
              <Descriptions.Item label="数量">{selected.amount}</Descriptions.Item>
              <Descriptions.Item label="变动前余额">{selected.balance_before ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="变动后余额">{selected.balance_after ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="来源">{selected.source_type ? typeTag(selected.source_type) : '-'}</Descriptions.Item>
              <Descriptions.Item label="来源 ID">{renderSourceFilterLink(selected.source_type, selected.source_id)}</Descriptions.Item>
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
