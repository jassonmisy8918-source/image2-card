import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, Select, Space, Table, message } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import { exportRewardRecords, fetchRewardRecords } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, AdminRewardRecord } from '@/types/operations';

import {
  buildExportFileName,
  copyJsonToClipboard,
  createEmptyPage,
  downloadBlob,
  formatDate,
  getListQueryFromSearchParams,
  renderSourceFilterLink,
  renderUserFilterLink,
  statusTag,
  typeTag
} from './tableHelpers';

export function RewardRecordsPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminRewardRecord>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<AdminRewardRecord | null>(null);

  const getFilters = (): AdminListQuery => form.getFieldsValue();

  const load = async (
    nextPage = 1,
    nextPageSize = page.per_page,
    filters: AdminListQuery = getFilters()
  ): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchRewardRecords({ ...filters, page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载奖励记录失败'));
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
      const blob = await exportRewardRecords(getFilters());
      downloadBlob(blob, buildExportFileName('reward-records'));
      message.success('奖励记录导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出奖励记录失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const copyRecordJson = async (record: AdminRewardRecord): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制奖励记录 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制奖励记录 JSON 失败'));
    }
  };

  return (
    <PageCard title="奖励记录" description="查看注册、邀请、广告、首充和首次生成奖励发放情况。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="user_id" label="用户 ID">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <Select
              allowClear
              style={{ width: 180 }}
              options={[
                { label: '注册奖励', value: 'registration' },
                { label: '邀请奖励', value: 'invite' },
                { label: '广告奖励', value: 'ad' },
                { label: '首次生成', value: 'first_generation' },
                { label: '首次充值', value: 'first_recharge' }
              ]}
            />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 140 }}
              options={[
                { label: '待发放', value: 'pending' },
                { label: '已发放', value: 'granted' },
                { label: '失败', value: 'failed' }
              ]}
            />
          </Form.Item>
          <Form.Item name="source_type" label="来源">
            <Select
              allowClear
              style={{ width: 160 }}
              options={[
                { label: '邀请关系', value: 'invite_relation' },
                { label: '广告记录', value: 'ad_reward_record' },
                { label: '充值订单', value: 'payment_order' },
                { label: '任务', value: 'generation_task' }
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
            { title: '钻石', dataIndex: 'diamonds' },
            { title: '状态', dataIndex: 'status', render: (value) => statusTag(value) },
            { title: '来源', dataIndex: 'source_type', render: (value) => (value ? typeTag(value) : '-') },
            {
              title: '来源 ID',
              dataIndex: 'source_id',
              render: (value, record) => renderSourceFilterLink(record.source_type, value)
            },
            { title: '失败原因', dataIndex: 'failure_reason', ellipsis: true },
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
          title="奖励详情"
          open={Boolean(selected)}
          width={560}
          onClose={() => setSelected(null)}
          extra={selected ? <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button> : null}
        >
          {selected ? (
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="奖励 ID">{selected.id}</Descriptions.Item>
              <Descriptions.Item label="用户 ID">{renderUserFilterLink(selected.user_id)}</Descriptions.Item>
              <Descriptions.Item label="类型">{typeTag(selected.type)}</Descriptions.Item>
              <Descriptions.Item label="钻石">{selected.diamonds}</Descriptions.Item>
              <Descriptions.Item label="状态">{statusTag(selected.status)}</Descriptions.Item>
              <Descriptions.Item label="来源">{selected.source_type ? typeTag(selected.source_type) : '-'}</Descriptions.Item>
              <Descriptions.Item label="来源 ID">{renderSourceFilterLink(selected.source_type, selected.source_id)}</Descriptions.Item>
              <Descriptions.Item label="失败原因">{selected.failure_reason ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="发放时间">{formatDate(selected.granted_at)}</Descriptions.Item>
              <Descriptions.Item label="时间">{formatDate(selected.created_at)}</Descriptions.Item>
            </Descriptions>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
