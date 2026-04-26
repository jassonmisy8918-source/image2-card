import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, Modal, Select, Space, Table, message } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import { closeOrder, exportOrders, fetchOrder, fetchOrders, queryOrderRefund, refundOrder, syncOrder } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, AdminOrder } from '@/types/operations';

import {
  buildExportFileName,
  copyJsonToClipboard,
  createEmptyPage,
  downloadBlob,
  formatCents,
  formatDate,
  getListQueryFromSearchParams,
  renderJsonBlock,
  renderOrderFilterLink,
  renderSourceFilterLink,
  renderUserFilterLink,
  statusTag,
  typeTag
} from './tableHelpers';

export function OrdersPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<AdminOrder>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState<AdminOrder | null>(null);

  const getFilters = (): AdminListQuery => form.getFieldsValue();

  const load = async (
    nextPage = 1,
    nextPageSize = page.per_page,
    filters: AdminListQuery = getFilters()
  ): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchOrders({ ...filters, page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载订单列表失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const query = getListQueryFromSearchParams(searchParams);
    form.setFieldsValue(query);
    void load(Number(query.page ?? 1), Number(query.per_page ?? page.per_page), query);
  }, [searchParams]);

  const openOrderDetail = async (record: AdminOrder): Promise<void> => {
    setSelected(record);
    setDetailLoading(true);

    try {
      setSelected(await fetchOrder(record.id));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载订单详情失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const resetFilters = (): void => {
    form.resetFields();
    void load(1, page.per_page);
  };

  const exportCurrentFilters = async (): Promise<void> => {
    setExporting(true);
    try {
      const blob = await exportOrders(getFilters());
      downloadBlob(blob, buildExportFileName('orders'));
      message.success('订单导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出订单失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const copyRecordJson = async (record: AdminOrder): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制订单 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制订单 JSON 失败'));
    }
  };

  const confirmRefund = (record: AdminOrder): void => {
    Modal.confirm({
      title: `确认退款订单 ${record.order_no ?? record.id}？`,
      content: '将调用微信支付退款接口；只有微信退款成功后，后端才会冲正用户钻石。',
      okText: '确认退款',
      cancelText: '取消',
      onOk: async () => {
        try {
          const order = await refundOrder(record.id, 'admin_refund');
          setSelected((current) => (current?.id === record.id ? order : current));
          message.success('退款操作已提交');
          await load(page.current_page);
        } catch (error) {
          message.error(getApiErrorMessage(error, '提交退款失败'));
        }
      }
    });
  };

  const confirmClose = (record: AdminOrder): void => {
    Modal.confirm({
      title: `确认关闭订单 ${record.order_no ?? record.id}？`,
      content: '仅待支付订单可关闭；后端会调用微信支付关单接口。',
      okText: '确认关单',
      cancelText: '取消',
      onOk: async () => {
        try {
          const order = await closeOrder(record.id, 'admin_close');
          setSelected((current) => (current?.id === record.id ? order : current));
          message.success('关单成功');
          await load(page.current_page);
        } catch (error) {
          message.error(getApiErrorMessage(error, '关单失败'));
        }
      }
    });
  };

  const runOrderAction = async (
    record: AdminOrder,
    action: (id: number | string) => Promise<AdminOrder>,
    successMessage: string,
    fallbackError: string
  ): Promise<void> => {
    try {
      const order = await action(record.id);
      setSelected((current) => (current?.id === record.id ? order : current));
      message.success(successMessage);
      await load(page.current_page);
    } catch (error) {
      message.error(getApiErrorMessage(error, fallbackError));
    }
  };

  return (
    <PageCard title="订单管理" description="按订单号、用户和状态筛选充值订单，并保留退款操作入口。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="订单号 / 交易号" />
          </Form.Item>
          <Form.Item name="user_id" label="用户 ID">
            <Input allowClear placeholder="用户 ID" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 160 }}
              options={[
                { label: '待支付', value: 'pending' },
                { label: '已支付', value: 'paid' },
                { label: '已关闭', value: 'closed' },
                { label: '退款中', value: 'refund_pending' },
                { label: '退款异常', value: 'refund_failed' },
                { label: '已退款', value: 'refunded' }
              ]}
            />
          </Form.Item>
          <Form.Item name="payment_channel" label="渠道">
            <Select
              allowClear
              style={{ width: 140 }}
              options={[
                { label: '微信支付', value: 'wechat' }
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
            showSizeChanger: true,
            onChange: (nextPage, nextPageSize) => void load(nextPage, nextPageSize)
          }}
          columns={[
            {
              title: '订单号',
              dataIndex: 'order_no',
              render: (value, record) => renderOrderFilterLink(value ?? record.id)
            },
            { title: '用户', dataIndex: 'user_id', render: (value) => renderUserFilterLink(value) },
            { title: '套餐', dataIndex: 'package_name', render: (value) => value ?? '-' },
            { title: '金额', dataIndex: 'amount_cents', render: (value: number) => formatCents(value) },
            { title: '钻石', dataIndex: 'diamonds' },
            { title: '状态', dataIndex: 'status', render: (value) => statusTag(value) },
            { title: '退款状态', dataIndex: 'refund_status', render: (value) => (value ? statusTag(value) : '-') },
            { title: '创建时间', dataIndex: 'created_at', render: formatDate },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => void openOrderDetail(record)}>
                    详情
                  </Button>
                  <Button size="small" onClick={() => void copyRecordJson(record)}>
                    复制 JSON
                  </Button>
                  <Button size="small" onClick={() => void runOrderAction(record, syncOrder, '微信订单状态已同步', '同步微信订单失败')}>
                    查单
                  </Button>
                  <Button size="small" disabled={record.status !== 'pending'} onClick={() => confirmClose(record)}>
                    关单
                  </Button>
                  <Button size="small" danger disabled={record.status !== 'paid'} onClick={() => confirmRefund(record)}>
                    退款
                  </Button>
                  <Button
                    size="small"
                    disabled={!record.refund_no && record.status !== 'refund_pending'}
                    onClick={() => void runOrderAction(record, queryOrderRefund, '微信退款状态已同步', '查询退款失败')}
                  >
                    查退款
                  </Button>
                </Space>
              )
            }
          ]}
        />

        <Drawer
          title="订单详情"
          open={Boolean(selected)}
          width={720}
          onClose={() => setSelected(null)}
          extra={selected ? (
            <Space>
              <Button loading={detailLoading} onClick={() => void openOrderDetail(selected)}>
                刷新详情
              </Button>
              <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button>
              <Button onClick={() => void runOrderAction(selected, syncOrder, '微信订单状态已同步', '同步微信订单失败')}>
                查单
              </Button>
              <Button disabled={!selected.refund_no && selected.status !== 'refund_pending'} onClick={() => void runOrderAction(selected, queryOrderRefund, '微信退款状态已同步', '查询退款失败')}>
                查退款
              </Button>
            </Space>
          ) : null}
        >
          {selected ? (
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Descriptions title="基础信息" column={1} bordered size="small">
                <Descriptions.Item label="订单号">{renderOrderFilterLink(selected.order_no ?? selected.id)}</Descriptions.Item>
                <Descriptions.Item label="用户 ID">{renderUserFilterLink(selected.user_id)}</Descriptions.Item>
                <Descriptions.Item label="OpenID">{selected.openid ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="套餐">{selected.package_name ?? selected.package_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="金额">{formatCents(selected.amount_cents)}</Descriptions.Item>
                <Descriptions.Item label="钻石">{selected.diamonds}</Descriptions.Item>
                <Descriptions.Item label="状态">{statusTag(selected.status)}</Descriptions.Item>
              </Descriptions>
              {selected.user ? (
                <Descriptions title="关联用户" column={1} bordered size="small">
                  <Descriptions.Item label="用户 ID">{renderUserFilterLink(selected.user.id)}</Descriptions.Item>
                  <Descriptions.Item label="昵称">{selected.user.nickname ?? '微信用户'}</Descriptions.Item>
                  <Descriptions.Item label="OpenID">{selected.user.openid ?? selected.openid ?? '-'}</Descriptions.Item>
                  <Descriptions.Item label="邀请码">{selected.user.invite_code ?? '-'}</Descriptions.Item>
                  <Descriptions.Item label="钻石余额">{selected.user.diamond_balance ?? '-'}</Descriptions.Item>
                  <Descriptions.Item label="用户状态">
                    {selected.user.status ? statusTag(selected.user.status) : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="注册时间">{formatDate(selected.user.created_at)}</Descriptions.Item>
                </Descriptions>
              ) : null}
              <Descriptions title="支付与退款" column={1} bordered size="small">
                <Descriptions.Item label="支付渠道">{selected.payment_channel ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="预支付 ID">{selected.prepay_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="微信交易号">{selected.transaction_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="退款单号">{selected.refund_no ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="微信退款单号">{selected.wechat_refund_id ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="退款状态">{selected.refund_status ? statusTag(selected.refund_status) : '-'}</Descriptions.Item>
                <Descriptions.Item label="退款回调状态">
                  {selected.refund_notify_status ? statusTag(selected.refund_notify_status) : '-'}
                </Descriptions.Item>
                <Descriptions.Item label="退款原因">{selected.refund_reason ?? '-'}</Descriptions.Item>
              </Descriptions>
              <Descriptions title="时间信息" column={1} bordered size="small">
                <Descriptions.Item label="支付时间">{formatDate(selected.paid_at)}</Descriptions.Item>
                <Descriptions.Item label="关闭时间">{formatDate(selected.closed_at)}</Descriptions.Item>
                <Descriptions.Item label="退款发起时间">{formatDate(selected.refund_requested_at)}</Descriptions.Item>
                <Descriptions.Item label="退款完成时间">{formatDate(selected.refunded_at)}</Descriptions.Item>
                <Descriptions.Item label="创建时间">{formatDate(selected.created_at)}</Descriptions.Item>
              </Descriptions>
              {selected.related_diamond_ledgers?.length ? (
                <Table
                  size="small"
                  rowKey="id"
                  title={() => '关联钻石流水'}
                  dataSource={selected.related_diamond_ledgers}
                  pagination={false}
                  columns={[
                    { title: '流水 ID', dataIndex: 'id', width: 90 },
                    { title: '收支类型', dataIndex: 'type', render: (value) => typeTag(value) },
                    { title: '变动钻石', dataIndex: 'amount' },
                    { title: '变动前', dataIndex: 'balance_before', render: (value) => value ?? '-' },
                    { title: '变动后', dataIndex: 'balance_after', render: (value) => value ?? '-' },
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
              {renderJsonBlock('预支付 Payload', selected.prepay_payload)}
              {renderJsonBlock('查单 Payload', selected.query_payload)}
              {renderJsonBlock('关单 Payload', selected.close_payload)}
              {renderJsonBlock('退款 Payload', selected.refund_payload)}
              {renderJsonBlock('支付回调 Payload', selected.notify_payload)}
              {renderJsonBlock('退款回调 Payload', selected.refund_notify_payload)}
              {renderJsonBlock('支付回调失败 Payload', selected.notify_failure_payload)}
              {renderJsonBlock('退款失败 Payload', selected.refund_failure_payload)}
            </Space>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
