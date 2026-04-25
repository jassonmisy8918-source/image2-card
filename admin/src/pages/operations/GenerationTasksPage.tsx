import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Image, Input, Modal, Select, Space, Table, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { exportGenerationTasks, fetchGenerationTask, fetchGenerationTasks, refundGenerationTask, retryGenerationTask } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminGenerationTask, AdminListQuery } from '@/types/operations';

import {
  buildExportFileName,
  copyJsonToClipboard,
  createEmptyPage,
  downloadBlob,
  formatDate,
  renderJsonPreview,
  statusTag
} from './tableHelpers';

export function GenerationTasksPage(): JSX.Element {
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminGenerationTask>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState<AdminGenerationTask | null>(null);

  const getFilters = (): AdminListQuery => form.getFieldsValue();

  const load = async (nextPage = 1, nextPageSize = page.per_page): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchGenerationTasks({ ...getFilters(), page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载生成任务失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetFilters = (): void => {
    form.resetFields();
    void load(1, page.per_page);
  };

  const exportCurrentFilters = async (): Promise<void> => {
    setExporting(true);
    try {
      const blob = await exportGenerationTasks(getFilters());
      downloadBlob(blob, buildExportFileName('generation-tasks'));
      message.success('生成任务导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出生成任务失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const openTaskDetail = async (record: AdminGenerationTask): Promise<void> => {
    setSelected(record);
    setDetailLoading(true);

    try {
      setSelected(await fetchGenerationTask(record.id));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载生成任务详情失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const copyRecordJson = async (record: AdminGenerationTask): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制生成任务 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制生成任务 JSON 失败'));
    }
  };

  const confirmRetry = (record: AdminGenerationTask): void => {
    Modal.confirm({
      title: `确认重试任务 #${record.id}？`,
      content: '重试会重新进入后端生成队列，具体扣费/幂等策略以后端实现为准。',
      okText: '重试',
      cancelText: '取消',
      onOk: async () => {
        try {
          await retryGenerationTask(record.id);
          message.success('任务重试已提交');
          await load(page.current_page);
        } catch (error) {
          message.error(getApiErrorMessage(error, '提交重试失败'));
        }
      }
    });
  };

  const confirmRefund = (record: AdminGenerationTask): void => {
    Modal.confirm({
      title: `确认退回任务 #${record.id} 钻石？`,
      content: '这里只触发后台退款入口，钻石流水和重复退款防护以后端为准。',
      okText: '确认退款',
      cancelText: '取消',
      onOk: async () => {
        try {
          await refundGenerationTask(record.id, 'admin_generation_refund');
          message.success('退款操作已提交');
          await load(page.current_page);
        } catch (error) {
          message.error(getApiErrorMessage(error, '提交退款失败'));
        }
      }
    });
  };

  return (
    <PageCard title="生成任务" description="查看 AI 生成状态，提供失败任务重试和钻石退款入口。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="任务 ID / 失败原因" />
          </Form.Item>
          <Form.Item name="user_id" label="用户 ID">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 160 }}
              options={[
                { label: '待处理', value: 'pending' },
                { label: '排队中', value: 'queued' },
                { label: '生成中', value: 'processing' },
                { label: '已完成', value: 'succeeded' },
                { label: '失败', value: 'failed' },
                { label: '已取消', value: 'cancelled' }
              ]}
            />
          </Form.Item>
          <Form.Item name="image_type_id" label="模板 ID">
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
            { title: '用户', dataIndex: 'user_id' },
            { title: '模板', dataIndex: 'image_type_name', render: (value, record) => value ?? record.image_type_id ?? '-' },
            { title: '扣费', dataIndex: 'diamonds_cost', render: (value) => value ?? 0 },
            { title: '状态', dataIndex: 'status', render: (value) => statusTag(value) },
            { title: '钻石退款', dataIndex: 'refunded_at', render: (value) => (value ? statusTag('refunded') : '-') },
            { title: '失败原因', dataIndex: 'failure_reason', ellipsis: true },
            { title: '更新时间', dataIndex: 'updated_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => void openTaskDetail(record)}>
                    详情
                  </Button>
                  <Button size="small" onClick={() => void copyRecordJson(record)}>
                    复制 JSON
                  </Button>
                  <Button size="small" disabled={record.status !== 'failed'} onClick={() => confirmRetry(record)}>
                    重试
                  </Button>
                  <Button size="small" danger disabled={record.status !== 'failed'} onClick={() => confirmRefund(record)}>
                    退款
                  </Button>
                </Space>
              )
            }
          ]}
        />

        <Drawer
          title="生成任务详情"
          open={Boolean(selected)}
          width={640}
          onClose={() => setSelected(null)}
          extra={selected ? (
            <Space>
              <Button loading={detailLoading} onClick={() => void openTaskDetail(selected)}>
                刷新详情
              </Button>
              <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button>
            </Space>
          ) : null}
        >
          {selected ? (
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label="任务 ID">{selected.id}</Descriptions.Item>
                <Descriptions.Item label="用户 ID">{selected.user_id}</Descriptions.Item>
                <Descriptions.Item label="模板">{selected.image_type_name ?? selected.image_type_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="扣费">{selected.diamonds_cost ?? 0}</Descriptions.Item>
                <Descriptions.Item label="状态">{statusTag(selected.status)}</Descriptions.Item>
                <Descriptions.Item label="钻石退款">{selected.refunded_at ? statusTag('refunded') : '-'}</Descriptions.Item>
                <Descriptions.Item label="失败原因">{selected.failure_reason ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="提示词">{selected.prompt ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="创建时间">{formatDate(selected.created_at)}</Descriptions.Item>
                <Descriptions.Item label="更新时间">{formatDate(selected.updated_at)}</Descriptions.Item>
                <Descriptions.Item label="完成时间">{formatDate(selected.completed_at)}</Descriptions.Item>
                <Descriptions.Item label="退款时间">{formatDate(selected.refunded_at)}</Descriptions.Item>
              </Descriptions>
              {selected.input_image_url ? <Image width={180} src={selected.input_image_url} /> : null}
              {selected.result_images?.length ? (
                <Image.PreviewGroup>
                  <Space wrap>
                    {selected.result_images.map((url) => (
                      <Image key={url} width={140} src={url} />
                    ))}
                  </Space>
                </Image.PreviewGroup>
              ) : null}
              {renderJsonPreview(selected.input_payload, '暂无输入参数')}
              {renderJsonPreview(selected.response_payload, '暂无响应参数')}
            </Space>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
