import { useEffect, useState } from 'react';

import { Button, Descriptions, Drawer, Form, Input, InputNumber, Select, Space, Switch, Table, Tag, Typography, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { exportRechargePackages, fetchRechargePackage, fetchRechargePackages, saveRechargePackage } from '@/api/operations';
import { PageCard } from '@/components/PageCard';
import type { PaginatedData } from '@/types/api';
import type { AdminListQuery, RechargePackage, RechargePackagePayload } from '@/types/operations';

import { buildExportFileName, copyJsonToClipboard, createEmptyPage, downloadBlob, formatCents, formatDate } from './tableHelpers';

export function RechargePackagesPage(): JSX.Element {
  const [form] = Form.useForm<RechargePackagePayload>();
  const [filterForm] = Form.useForm<AdminListQuery>();
  const [page, setPage] = useState<PaginatedData<RechargePackage>>(createEmptyPage());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editing, setEditing] = useState<RechargePackage | null>(null);
  const [selected, setSelected] = useState<RechargePackage | null>(null);

  const getFilters = (): AdminListQuery => filterForm.getFieldsValue();

  const load = async (nextPage = 1, nextPageSize = page.per_page): Promise<void> => {
    setLoading(true);
    try {
      setPage(await fetchRechargePackages({ ...getFilters(), page: nextPage, per_page: nextPageSize }));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载充值套餐失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (values: RechargePackagePayload): Promise<void> => {
    setSaving(true);
    try {
      await saveRechargePackage(
        {
          name: values.name,
          diamonds: Number(values.diamonds ?? 0),
          bonus_diamonds: Number(values.bonus_diamonds ?? 0),
          price_cents: Number(values.price_cents ?? 0),
          description: values.description?.trim() || undefined,
          badge_text: values.badge_text?.trim() || undefined,
          sort_order: Number(values.sort_order ?? 0),
          is_enabled: Boolean(values.is_enabled)
        },
        editing?.id
      );

      message.success(editing ? '充值套餐已更新' : '充值套餐已创建');
      setEditing(null);
      form.resetFields();
      await load(page.current_page);
    } catch (error) {
      message.error(getApiErrorMessage(error, '保存充值套餐失败'));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (record: RechargePackage): void => {
    setEditing(record);
    form.setFieldsValue({
      name: record.name,
      diamonds: record.diamonds,
      bonus_diamonds: record.bonus_diamonds ?? 0,
      price_cents: record.price_cents,
      description: record.description ?? undefined,
      badge_text: record.badge_text ?? undefined,
      sort_order: record.sort_order ?? 0,
      is_enabled: record.is_enabled
    });
  };

  const toggleEnabled = async (record: RechargePackage, isEnabled: boolean): Promise<void> => {
    try {
      await saveRechargePackage(
        {
          name: record.name,
          diamonds: record.diamonds,
          bonus_diamonds: record.bonus_diamonds ?? 0,
          price_cents: record.price_cents,
          description: record.description ?? undefined,
          badge_text: record.badge_text ?? undefined,
          sort_order: record.sort_order ?? 0,
          is_enabled: isEnabled
        },
        record.id
      );
      message.success(isEnabled ? '套餐已启用' : '套餐已停用');
      await load(page.current_page);
    } catch (error) {
      message.error(getApiErrorMessage(error, '更新套餐状态失败'));
    }
  };

  const resetFilters = (): void => {
    filterForm.resetFields();
    void load(1, page.per_page);
  };

  const exportCurrentFilters = async (): Promise<void> => {
    setExporting(true);
    try {
      const blob = await exportRechargePackages(getFilters());
      downloadBlob(blob, buildExportFileName('recharge-packages'));
      message.success('充值套餐导出请求已生成');
    } catch (error) {
      message.error(getApiErrorMessage(error, '导出充值套餐失败，后端导出接口可能尚未接入'));
    } finally {
      setExporting(false);
    }
  };

  const openPackageDetail = async (record: RechargePackage): Promise<void> => {
    setSelected(record);
    setDetailLoading(true);

    try {
      setSelected(await fetchRechargePackage(record.id));
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载充值套餐详情失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const copyRecordJson = async (record: RechargePackage): Promise<void> => {
    try {
      await copyJsonToClipboard(record);
      message.success('已复制充值套餐 JSON');
    } catch (error) {
      message.error(getApiErrorMessage(error, '复制充值套餐 JSON 失败'));
    }
  };

  return (
    <PageCard title="充值套餐管理" description="配置小程序充值页展示的钻石套餐、售价、赠送钻石、排序和启用状态。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          initialValues={{ bonus_diamonds: 0, sort_order: 0, is_enabled: true }}
        >
          <Typography.Title level={5}>{editing ? `编辑套餐 #${editing.id}` : '创建套餐'}</Typography.Title>
          <Form.Item name="name" label="套餐名称" rules={[{ required: true, message: '请输入套餐名称' }]}>
            <Input placeholder="例如：新手体验包" />
          </Form.Item>
          <Form.Item name="diamonds" label="基础钻石" rules={[{ required: true, message: '请输入基础钻石数量' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="bonus_diamonds" label="赠送钻石">
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="price_cents" label="售价（分）" rules={[{ required: true, message: '请输入售价' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="description" label="展示说明">
            <Input />
          </Form.Item>
          <Form.Item name="badge_text" label="角标文案">
            <Input placeholder="例如：推荐 / 热卖 / 限时" />
          </Form.Item>
          <Form.Item name="sort_order" label="排序">
            <InputNumber precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={saving}>
              {editing ? '保存套餐' : '创建套餐'}
            </Button>
            {editing ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  form.resetFields();
                }}
              >
                取消编辑
              </Button>
            ) : null}
          </Space>
        </Form>

        <Form form={filterForm} layout="inline" onFinish={() => void load(1)}>
          <Form.Item name="keyword" label="关键词">
            <Input allowClear placeholder="套餐名称 / 展示说明" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              allowClear
              style={{ width: 140 }}
              options={[
                { label: '启用', value: 'enabled' },
                { label: '停用', value: 'disabled' }
              ]}
            />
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
            { title: 'ID', dataIndex: 'id', width: 80 },
            { title: '名称', dataIndex: 'name' },
            { title: '基础钻石', dataIndex: 'diamonds' },
            { title: '赠送钻石', dataIndex: 'bonus_diamonds', render: (value) => value ?? 0 },
            { title: '合计钻石', dataIndex: 'total_diamonds', render: (value, record) => value ?? record.diamonds + (record.bonus_diamonds ?? 0) },
            { title: '售价', dataIndex: 'price_cents', render: (value: number) => formatCents(value) },
            { title: '角标', dataIndex: 'badge_text', render: (value) => value ?? '-' },
            {
              title: '状态',
              dataIndex: 'is_enabled',
              render: (value: boolean, record) => (
                <Space>
                  <Tag color={value ? 'success' : 'default'}>{value ? '启用' : '停用'}</Tag>
                  <Switch size="small" checked={value} onChange={(checked) => void toggleEnabled(record, checked)} />
                </Space>
              )
            },
            { title: '排序', dataIndex: 'sort_order' },
            {
              title: '操作',
              render: (_, record) => (
                <Space>
                  <Button size="small" onClick={() => void openPackageDetail(record)}>
                    详情
                  </Button>
                  <Button size="small" onClick={() => void copyRecordJson(record)}>
                    复制 JSON
                  </Button>
                  <Button size="small" onClick={() => startEdit(record)}>
                    编辑
                  </Button>
                </Space>
              )
            }
          ]}
        />

        <Drawer
          title="充值套餐详情"
          open={Boolean(selected)}
          width={520}
          onClose={() => setSelected(null)}
          extra={selected ? (
            <Space>
              <Button loading={detailLoading} onClick={() => void openPackageDetail(selected)}>
                刷新详情
              </Button>
              <Button onClick={() => void copyRecordJson(selected)}>复制 JSON</Button>
            </Space>
          ) : null}
        >
          {selected ? (
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="套餐 ID">{selected.id}</Descriptions.Item>
              <Descriptions.Item label="名称">{selected.name}</Descriptions.Item>
              <Descriptions.Item label="基础钻石">{selected.diamonds}</Descriptions.Item>
              <Descriptions.Item label="赠送钻石">{selected.bonus_diamonds ?? 0}</Descriptions.Item>
              <Descriptions.Item label="合计钻石">{selected.total_diamonds ?? selected.diamonds + (selected.bonus_diamonds ?? 0)}</Descriptions.Item>
              <Descriptions.Item label="售价">{formatCents(selected.price_cents)}</Descriptions.Item>
              <Descriptions.Item label="展示说明">{selected.description ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="角标文案">{selected.badge_text ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={selected.is_enabled ? 'success' : 'default'}>{selected.is_enabled ? '启用' : '停用'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="排序">{selected.sort_order ?? 0}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{formatDate(selected.created_at)}</Descriptions.Item>
              <Descriptions.Item label="更新时间">{formatDate(selected.updated_at)}</Descriptions.Item>
            </Descriptions>
          ) : null}
        </Drawer>
      </Space>
    </PageCard>
  );
}
