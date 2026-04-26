import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, Select, Space, Table, message } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import { exportAdminOperationLogs, fetchAdminOperationLog, fetchAdminOperationLogs } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, AdminOperationLog } from '@/types/operations';

import {
  buildExportFileName,
  copyJsonToClipboard,
  createEmptyPage,
  downloadBlob,
  formatDate,
  getListQueryFromSearchParams,
  renderJsonBlock,
  renderTargetFilterLink,
  typeTag
} from './tableHelpers';

export function AdminOperationLogsPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminOperationLog>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState<AdminOperationLog | null>(null);

  const getFilters = (): AdminListQuery => form.getFieldsValue();

  const load = async (
    nextPage = 1,
    nextPageSize = page.per_page,
    filters: AdminListQuery = getFilters()
  ): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchAdminOperationLogs({ ...filters, page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载管理员操作日志失败'));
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
      const blob = await exportAdminOperationLogs(getFilters());
      downloadBlob(blob, buildExportFileName('admin-operation-logs'));
      message.success('操作日志导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出操作日志失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const copyRecordJson = async (record: AdminOperationLog): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制操作日志 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制操作日志 JSON 失败'));
    }
  };

  const openDetail = async (record: AdminOperationLog): Promise<void> => {
    setSelected(record);
    setDetailLoading(true);
    try {
      setSelected(await fetchAdminOperationLog(record.id));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载操作日志详情失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const adminLabel = (record: AdminOperationLog): string => {
    if (record.admin?.name || record.admin?.email) {
      return `${record.admin.name ?? '管理员'}${record.admin.email ? ` / ${record.admin.email}` : ''}`;
    }

    return record.admin_user_id ? `#${record.admin_user_id}` : '-';
  };

  return (
    <PageCard title="操作日志" description="查看后台配置、订单、任务、用户和资产类操作的审计记录。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="操作 / 目标 / IP" />
          </Form.Item>
          <Form.Item name="target_type" label="目标类型">
            <Select
              allowClear
              style={{ width: 180 }}
              options={[
                { label: '配置', value: 'config' },
                { label: '充值订单', value: 'payment_order' },
                { label: '生成任务', value: 'generation_task' },
                { label: '用户', value: 'user' },
                { label: '充值套餐', value: 'recharge_package' },
                { label: '奖励规则', value: 'reward_rule' }
              ]}
            />
          </Form.Item>
          <Form.Item name="target_id" label="目标 ID">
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
            { title: '管理员', dataIndex: 'admin_user_id', render: (value) => value ?? '-' },
            { title: '操作', dataIndex: 'action', ellipsis: true },
            { title: '目标类型', dataIndex: 'target_type', render: (value) => typeTag(value) },
            {
              title: '目标 ID',
              dataIndex: 'target_id',
              render: (value, record) => renderTargetFilterLink(record.target_type, value)
            },
            { title: 'IP', dataIndex: 'ip', render: (value) => value ?? '-' },
            { title: '时间', dataIndex: 'created_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => void openDetail(record)}>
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
          title="操作日志详情"
          open={Boolean(selected)}
          width={720}
          onClose={() => setSelected(null)}
          extra={selected ? (
            <Space>
              <Button loading={detailLoading} onClick={() => void openDetail(selected)}>
                刷新详情
              </Button>
              <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button>
            </Space>
          ) : null}
        >
          {selected ? (
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Descriptions title="审计摘要" column={1} bordered size="small">
                <Descriptions.Item label="日志 ID">{selected.id}</Descriptions.Item>
                <Descriptions.Item label="管理员">{adminLabel(selected)}</Descriptions.Item>
                <Descriptions.Item label="操作">{selected.action}</Descriptions.Item>
                <Descriptions.Item label="目标类型">{selected.target_type ? typeTag(selected.target_type) : '-'}</Descriptions.Item>
                <Descriptions.Item label="目标 ID">{renderTargetFilterLink(selected.target_type, selected.target_id)}</Descriptions.Item>
                <Descriptions.Item label="请求方法">{selected.method ?? selected.payload_summary?.method ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="请求路径">{selected.path ?? selected.payload_summary?.path ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="IP">{selected.ip ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="时间">{formatDate(selected.created_at)}</Descriptions.Item>
              </Descriptions>
              <Descriptions title="请求上下文" column={1} bordered size="small">
                <Descriptions.Item label="User Agent">{selected.user_agent ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="是否有输入">{selected.payload_summary?.has_input ? '是' : '否'}</Descriptions.Item>
                <Descriptions.Item label="输入字段">
                  {selected.payload_summary?.input_keys?.length ? selected.payload_summary.input_keys.join(', ') : '-'}
                </Descriptions.Item>
              </Descriptions>
              {renderJsonBlock('输入 Payload', selected.input_payload)}
              {renderJsonBlock('完整 Payload', selected.payload)}
            </Space>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
