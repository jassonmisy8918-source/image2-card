import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, Select, Space, Table, message } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import { exportAiCallLogs, fetchAiCallLog, fetchAiCallLogs } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminAiCallLog, AdminListQuery } from '@/types/operations';

import {
  buildExportFileName,
  copyJsonToClipboard,
  createEmptyPage,
  downloadBlob,
  formatDate,
  getListQueryFromSearchParams,
  renderFilterLink,
  renderJsonPreview,
  renderTaskFilterLink,
  statusTag
} from './tableHelpers';

export function AiCallLogsPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminAiCallLog>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState<AdminAiCallLog | null>(null);

  const getFilters = (): AdminListQuery => form.getFieldsValue();

  const load = async (
    nextPage = 1,
    nextPageSize = page.per_page,
    filters: AdminListQuery = getFilters()
  ): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchAiCallLogs({ ...filters, page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载 AI 调用日志失败'));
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
      const blob = await exportAiCallLogs(getFilters());
      downloadBlob(blob, buildExportFileName('ai-call-logs'));
      message.success('AI 调用日志导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出 AI 调用日志失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const openLogDetail = async (record: AdminAiCallLog): Promise<void> => {
    setSelected(record);
    setDetailLoading(true);

    try {
      setSelected(await fetchAiCallLog(record.id));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载 AI 调用详情失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const copyRecordJson = async (record: AdminAiCallLog): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制 AI 调用日志 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制 AI 调用日志 JSON 失败'));
    }
  };

  return (
    <PageCard title="AI 调用日志" description="查看 Provider 请求、响应、耗时和错误信息。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="错误信息 / 任务 ID" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 140 }}
              options={[
                { label: '成功', value: 'succeeded' },
                { label: '失败', value: 'failed' },
                { label: '超时', value: 'timeout' }
              ]}
            />
          </Form.Item>
          <Form.Item name="provider_id" label="Provider ID">
            <Input allowClear style={{ width: 130 }} />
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
            {
              title: '请求 ID',
              dataIndex: 'request_id',
              render: (value) => renderFilterLink(value, '/operations/ai-call-logs', { keyword: value })
            },
            { title: '任务', dataIndex: 'generation_task_id', render: (value) => renderTaskFilterLink(value) },
            { title: 'Provider', dataIndex: 'provider_name', render: (value, record) => value ?? record.ai_provider_config_id ?? '-' },
            { title: '模型', dataIndex: 'model', render: (value) => value ?? '-' },
            { title: '耗时', dataIndex: 'latency_ms', render: (value) => (value ? `${value} ms` : '-') },
            { title: 'HTTP', dataIndex: 'http_status', render: (value) => value ?? '-' },
            { title: '状态', dataIndex: 'status', render: (value) => statusTag(value) },
            { title: '错误', dataIndex: 'error_message', ellipsis: true },
            { title: '时间', dataIndex: 'created_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => void openLogDetail(record)}>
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
          title="AI 调用详情"
          open={Boolean(selected)}
          width={720}
          onClose={() => setSelected(null)}
          extra={selected ? (
            <Space>
              <Button loading={detailLoading} onClick={() => void openLogDetail(selected)}>
                刷新详情
              </Button>
              <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button>
            </Space>
          ) : null}
        >
          {selected ? (
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label="日志 ID">{selected.id}</Descriptions.Item>
                <Descriptions.Item label="请求 ID">
                  {renderFilterLink(selected.request_id, '/operations/ai-call-logs', { keyword: selected.request_id ?? undefined })}
                </Descriptions.Item>
                <Descriptions.Item label="任务 ID">{renderTaskFilterLink(selected.generation_task_id)}</Descriptions.Item>
                <Descriptions.Item label="Provider">{selected.provider_name ?? selected.ai_provider_config_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="模型">{selected.model ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="接口路径">{selected.endpoint_path ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="耗时">{selected.latency_ms ? `${selected.latency_ms} ms` : '-'}</Descriptions.Item>
                <Descriptions.Item label="HTTP 状态">{selected.http_status ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="状态">{statusTag(selected.status)}</Descriptions.Item>
                <Descriptions.Item label="错误">{selected.error_message ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="时间">{formatDate(selected.created_at)}</Descriptions.Item>
              </Descriptions>
              {renderJsonPreview(selected.request_payload)}
              {renderJsonPreview(selected.response_payload)}
            </Space>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
