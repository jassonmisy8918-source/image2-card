import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, InputNumber, Modal, Select, Space, Table, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { adjustUserDiamonds, exportUsers, fetchUser, fetchUsers } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, AdminUser, DiamondAdjustmentPayload } from '@/types/operations';

import { buildExportFileName, copyJsonToClipboard, createEmptyPage, downloadBlob, formatDate, statusTag } from './tableHelpers';

export function UsersPage(): JSX.Element {
  const [filterForm] = Form.useForm<AdminListQuery>();
  const [adjustForm] = Form.useForm<DiamondAdjustmentPayload>();
  const [page, setPage] = useState<PaginatedData<AdminUser>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<AdminUser | null>(null);

  const getFilters = (): AdminListQuery => filterForm.getFieldsValue();

  const load = async (nextPage = 1): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchUsers({ ...getFilters(), page: nextPage }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载用户列表失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetFilters = (): void => {
    filterForm.resetFields();
    void load(1);
  };

  const exportCurrentFilters = async (): Promise<void> => {
    setExporting(true);
    try {
      const blob = await exportUsers(getFilters());
      downloadBlob(blob, buildExportFileName('users'));
      message.success('用户导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出用户失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const openUserDetail = async (record: AdminUser): Promise<void> => {
    setSelected(record);
    setDetailLoading(true);

    try {
      setSelected(await fetchUser(record.id));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载用户详情失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const copyRecordJson = async (record: AdminUser): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制用户 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制用户 JSON 失败'));
    }
  };

  const submitAdjustment = async (): Promise<void> => {
    if (!adjustTarget) {
      return;
    }

    try {
      const values = await adjustForm.validateFields();
      await adjustUserDiamonds(adjustTarget.id, {
        amount: Number(values.amount ?? 0),
        remark: values.remark
      });
      message.success('钻石调整已提交');
      setAdjustTarget(null);
      adjustForm.resetFields();
      await load(page.current_page);
    } catch (error) {
      if (error instanceof Error) {
        message.error(getApiErrorMessage(error, '钻石调整失败'));
      }
    }
  };

  return (
    <PageCard title="用户管理" description="查看小程序用户、邀请关系和钻石余额，并提供人工调整入口。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={filterForm} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="昵称 / openid / 邀请码" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 140 }}
              options={[
                { label: '正常', value: 'active' },
                { label: '禁用', value: 'disabled' }
              ]}
            />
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
            showSizeChanger: false,
            onChange: (nextPage) => void load(nextPage)
          }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 90 },
            { title: '昵称', dataIndex: 'nickname', render: (value) => value ?? '微信用户' },
            { title: '钻石余额', dataIndex: 'diamond_balance' },
            { title: '邀请码', dataIndex: 'invite_code', render: (value) => value ?? '-' },
            { title: '邀请人数', dataIndex: 'invited_count', render: (value) => value ?? '-' },
            { title: '邀请人', dataIndex: 'inviter_id', render: (value) => value ?? '-' },
            { title: '状态', dataIndex: 'status', render: (value) => statusTag(value ?? 'active') },
            { title: '注册时间', dataIndex: 'created_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => void openUserDetail(record)}>
                    详情
                  </Button>
                  <Button size="small" onClick={() => void copyRecordJson(record)}>
                    复制 JSON
                  </Button>
                  <Button size="small" onClick={() => setAdjustTarget(record)}>
                    调整钻石
                  </Button>
                </Space>
              )
            }
          ]}
        />

        <Drawer
          title="用户详情"
          open={Boolean(selected)}
          width={520}
          onClose={() => setSelected(null)}
          extra={selected ? (
            <Space>
              <Button loading={detailLoading} onClick={() => void openUserDetail(selected)}>
                刷新详情
              </Button>
              <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button>
            </Space>
          ) : null}
        >
          {selected ? (
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="用户 ID">{selected.id}</Descriptions.Item>
              <Descriptions.Item label="昵称">{selected.nickname ?? '微信用户'}</Descriptions.Item>
              <Descriptions.Item label="OpenID">{selected.openid ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="UnionID">{selected.unionid ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="钻石余额">{selected.diamond_balance}</Descriptions.Item>
              <Descriptions.Item label="累计充值钻石">{selected.total_recharged_diamonds ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="累计消费钻石">{selected.total_consumed_diamonds ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="邀请码">{selected.invite_code ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="邀请人">{selected.inviter_id ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="邀请人数">{selected.invited_count ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="状态">{statusTag(selected.status ?? 'active')}</Descriptions.Item>
              <Descriptions.Item label="最后登录">{formatDate(selected.last_login_at)}</Descriptions.Item>
              <Descriptions.Item label="注册时间">{formatDate(selected.created_at)}</Descriptions.Item>
              <Descriptions.Item label="更新时间">{formatDate(selected.updated_at)}</Descriptions.Item>
            </Descriptions>
          ) : null}
        </Drawer>

        <Modal
          title={adjustTarget ? `调整用户 #${adjustTarget.id} 钻石` : '调整钻石'}
          open={Boolean(adjustTarget)}
          okText="提交调整"
          cancelText="取消"
          onOk={() => void submitAdjustment()}
          onCancel={() => {
            setAdjustTarget(null);
            adjustForm.resetFields();
          }}
        >
          <Form form={adjustForm} layout="vertical">
            <Form.Item name="amount" label="调整数量" rules={[{ required: true }]}>
              <InputNumber style={{ width: '100%' }} placeholder="正数增加，负数扣减" />
            </Form.Item>
            <Form.Item name="remark" label="调整原因" rules={[{ required: true }]}>
              <Input.TextArea rows={3} placeholder="例如：客服补偿 / 风控扣减" />
            </Form.Item>
          </Form>
        </Modal>
      </Space>
    </PageCard>
  );
}
