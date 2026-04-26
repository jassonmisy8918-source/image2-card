import { useEffect, useState, type Key } from 'react';

import { Button, Descriptions, Drawer, Form, Input, InputNumber, Modal, Select, Space, Table, message } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import {
  adjustUserDiamonds,
  batchUpdateUserStatus,
  exportUsers,
  fetchUser,
  fetchUsers,
  updateUserStatus
} from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, AdminUser, DiamondAdjustmentPayload, UserStatusPayload } from '@/types/operations';

import {
  buildExportFileName,
  copyJsonToClipboard,
  createEmptyPage,
  downloadBlob,
  formatDate,
  getListQueryFromSearchParams,
  renderFilterLink,
  renderSourceFilterLink,
  renderUserFilterLink,
  statusTag,
  typeTag
} from './tableHelpers';

export function UsersPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [filterForm] = Form.useForm<AdminListQuery>();
  const [adjustForm] = Form.useForm<DiamondAdjustmentPayload>();
  const [statusForm] = Form.useForm<UserStatusPayload>();
  const [page, setPage] = useState<PaginatedData<AdminUser>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [batchUpdating, setBatchUpdating] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<AdminUser | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);

  const getFilters = (): AdminListQuery => filterForm.getFieldsValue();

  const load = async (nextPage = 1, filters = getFilters()): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchUsers({ ...filters, page: nextPage }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载用户列表失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const query = getListQueryFromSearchParams(searchParams);
    filterForm.setFieldsValue(query);
    void load(Number(query.page ?? 1), query);
  }, [searchParams]);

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

  const nextStatusFor = (record: AdminUser): UserStatusPayload['status'] =>
    record.status === 'disabled' ? 'active' : 'disabled';

  const openStatusModal = (record: AdminUser): void => {
    setStatusTarget(record);
    statusForm.setFieldsValue({
      status: nextStatusFor(record),
      reason: ''
    });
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

  const submitStatus = async (): Promise<void> => {
    if (!statusTarget) {
      return;
    }

    try {
      const values = await statusForm.validateFields();
      const updated = await updateUserStatus(statusTarget.id, {
        status: values.status,
        reason: values.reason
      });
      message.success(values.status === 'active' ? '用户已启用' : '用户已禁用');
      setStatusTarget(null);
      statusForm.resetFields();
      setSelectedRowKeys((keys) => keys.filter((key) => key !== statusTarget.id));
      if (selected?.id === updated.id) {
        setSelected(await fetchUser(updated.id));
      }
      await load(page.current_page);
    } catch (error) {
      if (error instanceof Error) {
        message.error(getApiErrorMessage(error, '更新用户状态失败'));
      }
    }
  };

  const submitBatchStatus = (status: UserStatusPayload['status']): void => {
    const ids = selectedRowKeys.map(String);

    Modal.confirm({
      title: `确认批量${status === 'active' ? '启用' : '禁用'} ${ids.length} 个用户？`,
      content: '页面会优先调用批量状态接口；如果接口不可用，再回退为逐个更新用户状态。',
      okText: '提交',
      cancelText: '取消',
      onOk: async () => {
        setBatchUpdating(true);
        try {
          let fallbackUsed = false;

          try {
            await batchUpdateUserStatus({
              ids,
              status,
              reason: 'admin_batch_status_update'
            });
          } catch {
            fallbackUsed = true;
            await Promise.all(
              ids.map((id) =>
                updateUserStatus(id, {
                  status,
                  reason: 'admin_batch_status_update_fallback'
                })
              )
            );
          }

          message.success(fallbackUsed ? '批量接口不可用，已回退逐个更新。' : '批量状态更新已提交。');
          setSelectedRowKeys([]);
          await load(page.current_page);
        } catch (error) {
          message.error(getApiErrorMessage(error, '批量更新用户状态失败'));
        } finally {
          setBatchUpdating(false);
        }
      }
    });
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

        <Space>
          <Button disabled={!selectedRowKeys.length} loading={batchUpdating} onClick={() => submitBatchStatus('active')}>
            批量启用
          </Button>
          <Button
            danger
            disabled={!selectedRowKeys.length}
            loading={batchUpdating}
            onClick={() => submitBatchStatus('disabled')}
          >
            批量禁用
          </Button>
          {selectedRowKeys.length ? <span>已选择 {selectedRowKeys.length} 项</span> : null}
        </Space>

        <Table
          loading={loading}
          rowKey="id"
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys
          }}
          dataSource={page.data}
          pagination={{
            current: page.current_page,
            total: page.total,
            pageSize: page.per_page,
            showSizeChanger: false,
            onChange: (nextPage) => void load(nextPage)
          }}
          columns={[
            {
              title: 'ID',
              dataIndex: 'id',
              width: 90,
              render: (value) => renderFilterLink(value, '/operations/users', { keyword: value })
            },
            { title: '昵称', dataIndex: 'nickname', render: (value) => value ?? '微信用户' },
            { title: '钻石余额', dataIndex: 'diamond_balance' },
            { title: '邀请码', dataIndex: 'invite_code', render: (value) => value ?? '-' },
            { title: '邀请人数', dataIndex: 'invited_count', render: (value) => value ?? '-' },
            { title: '邀请人', dataIndex: 'inviter_id', render: (value) => renderUserFilterLink(value) },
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
                  <Button danger={record.status !== 'disabled'} size="small" onClick={() => openStatusModal(record)}>
                    {record.status === 'disabled' ? '启用' : '禁用'}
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
              <Descriptions.Item label="用户 ID">
                {renderFilterLink(selected.id, '/operations/users', { keyword: selected.id })}
              </Descriptions.Item>
              <Descriptions.Item label="昵称">{selected.nickname ?? '微信用户'}</Descriptions.Item>
              <Descriptions.Item label="OpenID">{selected.openid ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="UnionID">{selected.unionid ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="钻石余额">{selected.diamond_balance}</Descriptions.Item>
              <Descriptions.Item label="累计充值钻石">{selected.total_recharged_diamonds ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="累计消费钻石">{selected.total_consumed_diamonds ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="邀请码">{selected.invite_code ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="邀请人">
                {selected.inviter ? renderUserFilterLink(selected.inviter.id) : renderUserFilterLink(selected.inviter_id)}
              </Descriptions.Item>
              <Descriptions.Item label="邀请人数">{selected.invited_count ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="邀请关系">
                {selected.invite_relation
                  ? `#${selected.invite_relation.id} / ${selected.invite_relation.status ?? '-'} / 奖励：${formatDate(
                      selected.invite_relation.rewarded_at
                    )}`
                  : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="状态">{statusTag(selected.status ?? 'active')}</Descriptions.Item>
              <Descriptions.Item label="最后登录">{formatDate(selected.last_login_at)}</Descriptions.Item>
              <Descriptions.Item label="注册时间">{formatDate(selected.created_at)}</Descriptions.Item>
              <Descriptions.Item label="更新时间">{formatDate(selected.updated_at)}</Descriptions.Item>
            </Descriptions>
          ) : null}

          {selected?.recent_invited_users?.length ? (
            <Table
              size="small"
              rowKey="id"
              title={() => '最近邀请用户'}
              style={{ marginTop: 16 }}
              dataSource={selected.recent_invited_users}
              pagination={false}
              columns={[
                { title: '用户 ID', dataIndex: 'id', width: 90, render: (value) => renderUserFilterLink(value) },
                { title: '昵称', dataIndex: 'nickname', render: (value) => value ?? '微信用户' },
                { title: '邀请码', dataIndex: 'invite_code', render: (value) => value ?? '-' },
                { title: '状态', dataIndex: 'status', render: (value) => statusTag(value ?? 'active') },
                { title: '注册时间', dataIndex: 'created_at', render: formatDate }
              ]}
            />
          ) : null}

          {selected?.reward_summary?.length ? (
            <Table
              size="small"
              rowKey={(record) => `${record.type}-${record.status}`}
              title={() => '奖励汇总'}
              style={{ marginTop: 16 }}
              dataSource={selected.reward_summary}
              pagination={false}
              columns={[
                { title: '奖励类型', dataIndex: 'type', render: (value) => typeTag(value) },
                { title: '状态', dataIndex: 'status', render: (value) => statusTag(value) },
                { title: '记录数', dataIndex: 'records_count' },
                { title: '钻石合计', dataIndex: 'diamonds_sum' }
              ]}
            />
          ) : null}

          {selected?.ledger_summary?.length ? (
            <Table
              size="small"
              rowKey={(record) => `${record.type}-${record.source_type ?? 'none'}`}
              title={() => '流水汇总'}
              style={{ marginTop: 16 }}
              dataSource={selected.ledger_summary}
              pagination={false}
              columns={[
                { title: '收支类型', dataIndex: 'type', render: (value) => typeTag(value) },
                { title: '来源', dataIndex: 'source_type', render: (value) => (value ? typeTag(value) : '-') },
                { title: '记录数', dataIndex: 'records_count' },
                { title: '钻石合计', dataIndex: 'amount_sum' }
              ]}
            />
          ) : null}

          {selected?.recent_reward_records?.length ? (
            <Table
              size="small"
              rowKey="id"
              title={() => '最近奖励记录'}
              style={{ marginTop: 16 }}
              dataSource={selected.recent_reward_records}
              pagination={false}
              columns={[
                { title: 'ID', dataIndex: 'id', width: 80 },
                { title: '类型', dataIndex: 'type', render: (value) => typeTag(value) },
                { title: '钻石', dataIndex: 'diamonds' },
                { title: '状态', dataIndex: 'status', render: (value) => statusTag(value) },
                { title: '来源', dataIndex: 'source_type', render: (value) => (value ? typeTag(value) : '-') },
                {
                  title: '来源 ID',
                  dataIndex: 'source_id',
                  render: (value, record) => renderSourceFilterLink(record.source_type, value)
                },
                { title: '领取时间', dataIndex: 'claimed_at', render: formatDate },
                { title: '时间', dataIndex: 'created_at', render: formatDate }
              ]}
            />
          ) : null}

          {selected?.recent_diamond_ledgers?.length ? (
            <Table
              size="small"
              rowKey="id"
              title={() => '最近钻石流水'}
              style={{ marginTop: 16 }}
              dataSource={selected.recent_diamond_ledgers}
              pagination={false}
              columns={[
                { title: 'ID', dataIndex: 'id', width: 80 },
                { title: '类型', dataIndex: 'type', render: (value) => typeTag(value) },
                { title: '数量', dataIndex: 'amount' },
                { title: '变动前', dataIndex: 'balance_before', render: (value) => value ?? '-' },
                { title: '余额', dataIndex: 'balance_after', render: (value) => value ?? '-' },
                { title: '来源', dataIndex: 'source_type', render: (value) => (value ? typeTag(value) : '-') },
                {
                  title: '来源 ID',
                  dataIndex: 'source_id',
                  render: (value, record) => renderSourceFilterLink(record.source_type, value)
                },
                { title: '备注', dataIndex: 'remark', render: (value) => value ?? '-' },
                { title: '时间', dataIndex: 'created_at', render: formatDate }
              ]}
            />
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

        <Modal
          title={statusTarget ? `${statusTarget.status === 'disabled' ? '启用' : '禁用'}用户 #${statusTarget.id}` : '更新用户状态'}
          open={Boolean(statusTarget)}
          okText="提交"
          cancelText="取消"
          onOk={() => void submitStatus()}
          onCancel={() => {
            setStatusTarget(null);
            statusForm.resetFields();
          }}
        >
          <Form form={statusForm} layout="vertical">
            <Form.Item name="status" label="目标状态" rules={[{ required: true }]}>
              <Select
                options={[
                  { label: '正常', value: 'active' },
                  { label: '禁用', value: 'disabled' }
                ]}
              />
            </Form.Item>
            <Form.Item name="reason" label="操作原因">
              <Input.TextArea rows={3} placeholder="例如：风控禁用 / 客诉恢复 / 误封恢复" />
            </Form.Item>
          </Form>
        </Modal>
      </Space>
    </PageCard>
  );
}
