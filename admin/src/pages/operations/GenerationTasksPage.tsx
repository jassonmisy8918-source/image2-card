import { useEffect, useState, type Key } from 'react';

import { Button, Descriptions, Drawer, Form, Image, Input, Modal, Select, Space, Table, message } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import {
  batchCancelGenerationTasks,
  cancelGenerationTask,
  exportGenerationTasks,
  fetchGenerationTask,
  fetchGenerationTasks,
  refundGenerationTask,
  retryGenerationTask
} from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminGenerationResultAction, AdminGenerationTask, AdminListQuery } from '@/types/operations';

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
  renderUserFilterLink,
  statusTag
} from './tableHelpers';

export function GenerationTasksPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminGenerationTask>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [batchCancelling, setBatchCancelling] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState<AdminGenerationTask | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);

  const getFilters = (): AdminListQuery => form.getFieldsValue();

  const load = async (
    nextPage = 1,
    nextPageSize = page.per_page,
    filters: AdminListQuery = getFilters()
  ): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchGenerationTasks({ ...filters, page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载生成任务失败'));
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

  const renderResultActions = (actions?: AdminGenerationResultAction[] | null): JSX.Element | null => {
    if (!actions?.length) {
      return null;
    }

    return (
      <Table
        size="small"
        rowKey="id"
        dataSource={actions}
        pagination={false}
        title={() => '用户动作记录'}
        columns={[
          { title: '动作', dataIndex: 'action', width: 120 },
          { title: '图片序号', dataIndex: 'result_index', width: 90, render: (value: unknown) => value ?? '-' },
          { title: '渠道', dataIndex: 'channel', width: 100, render: (value: unknown) => value ?? '-' },
          { title: '场景', dataIndex: 'scene', width: 100, render: (value: unknown) => value ?? '-' },
          { title: '时间', dataIndex: 'created_at', width: 180, render: formatDate },
          {
            title: '元数据',
            dataIndex: 'metadata',
            render: (value: unknown) => renderJsonPreview(value, '-')
          }
        ]}
      />
    );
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

  const confirmCancel = (record: AdminGenerationTask): void => {
    Modal.confirm({
      title: `确认取消任务 #${record.id}？`,
      content: '仅待处理或排队中的任务可以取消；后端会退回本次生成扣除的钻石并写入操作日志。',
      okText: '确认取消',
      cancelText: '返回',
      onOk: async () => {
        try {
          await cancelGenerationTask(record.id, 'admin_generation_cancel');
          message.success('任务已取消');
          await load(page.current_page, page.per_page);
        } catch (error) {
          message.error(getApiErrorMessage(error, '取消任务失败'));
        }
      }
    });
  };

  const confirmBatchCancel = (): void => {
    const ids = selectedRowKeys.map(String);
    const cancellableIds = page.data
      .filter((record) => ids.includes(String(record.id)) && ['pending', 'queued'].includes(record.status))
      .map((record) => record.id);

    Modal.confirm({
      title: `确认批量取消 ${cancellableIds.length} 个任务？`,
      content: '仅 pending / queued 任务会提交取消；其它状态不会提交，避免误操作正在处理或已完成的任务。',
      okText: '批量取消',
      cancelText: '返回',
      onOk: async () => {
        setBatchCancelling(true);
        try {
          let fallbackUsed = false;

          try {
            await batchCancelGenerationTasks({
              ids: cancellableIds,
              reason: 'admin_generation_batch_cancel'
            });
          } catch {
            fallbackUsed = true;
            await Promise.all(
              cancellableIds.map((id) => cancelGenerationTask(id, 'admin_generation_batch_cancel_fallback'))
            );
          }

          message.success(fallbackUsed ? '批量接口不可用，已回退逐条取消。' : '批量取消已提交。');
          setSelectedRowKeys([]);
          await load(page.current_page, page.per_page);
        } catch (error) {
          message.error(getApiErrorMessage(error, '批量取消生成任务失败'));
        } finally {
          setBatchCancelling(false);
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

  const selectedCancellableCount = page.data.filter(
    (record) => selectedRowKeys.map(String).includes(String(record.id)) && ['pending', 'queued'].includes(record.status)
  ).length;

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

        <Space>
          <Button
            danger
            disabled={!selectedCancellableCount}
            loading={batchCancelling}
            onClick={confirmBatchCancel}
          >
            批量取消 pending/queued
          </Button>
          {selectedRowKeys.length ? (
            <span>
              已选择 {selectedRowKeys.length} 项，可取消 {selectedCancellableCount} 项
            </span>
          ) : null}
        </Space>

        <Table
          loading={loading}
          rowKey="id"
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({
              disabled: !['pending', 'queued'].includes(record.status)
            })
          }}
          dataSource={page.data}
          pagination={{
            current: page.current_page,
            total: page.total,
            pageSize: page.per_page,
            showSizeChanger: true,
            onChange: (nextPage, nextPageSize) => void load(nextPage, nextPageSize)
          }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 90, render: (value) => renderTaskFilterLink(value) },
            { title: '用户', dataIndex: 'user_id', render: (value) => renderUserFilterLink(value) },
            {
              title: '模板',
              dataIndex: 'image_type_name',
              render: (value, record) =>
                record.image_type_id
                  ? renderFilterLink(value ?? record.image_type_id, '/operations/generation-tasks', {
                      image_type_id: record.image_type_id
                    })
                  : '-'
            },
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
                  <Button
                    size="small"
                    disabled={!['pending', 'queued'].includes(record.status)}
                    onClick={() => confirmCancel(record)}
                  >
                    取消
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
                <Descriptions.Item label="任务 ID">{renderTaskFilterLink(selected.id)}</Descriptions.Item>
                <Descriptions.Item label="用户 ID">{renderUserFilterLink(selected.user_id)}</Descriptions.Item>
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
              {renderResultActions(selected.result_actions)}
              {renderJsonPreview(selected.input_payload, '暂无输入参数')}
              {renderJsonPreview(selected.response_payload, '暂无响应参数')}
            </Space>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
