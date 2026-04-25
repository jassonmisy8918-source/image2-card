import { useEffect, useState } from 'react';

import { Button, Form, Input, InputNumber, Space, Switch, Table, Tag, Typography, message } from 'antd';

import { fetchCategories, saveCategory } from '@/api/catalog';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { Category, CategoryPayload } from '@/types/catalog';

function optionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

export function CategoriesPage(): JSX.Element {
  const [form] = Form.useForm<CategoryPayload>();
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const load = async (): Promise<void> => {
    setLoading(true);
    try {
      const result = await fetchCategories();
      setItems(result.data);
    } catch (error) {
      message.error(getApiErrorMessage(error, '加载分类失败'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (values: CategoryPayload): Promise<void> => {
    setSaving(true);
    try {
      await saveCategory({
        ...values,
        parent_id: values.parent_id ?? null,
        slug: optionalText(values.slug),
        cover_url: optionalText(values.cover_url),
        sort_order: Number(values.sort_order ?? 0),
        is_enabled: Boolean(values.is_enabled)
      }, editing?.id);
      message.success(editing ? '分类已更新' : '分类已保存');
      resetForm();
      await load();
    } catch (error) {
      message.error(getApiErrorMessage(error, '保存分类失败'));
    } finally {
      setSaving(false);
    }
  };

  const resetForm = (): void => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ sort_order: 0, is_enabled: true });
  };

  const editCategory = (record: Category): void => {
    setEditing(record);
    form.setFieldsValue({
      parent_id: record.parent_id ?? null,
      name: record.name,
      slug: record.slug ?? null,
      cover_url: record.cover_url ?? null,
      sort_order: record.sort_order,
      is_enabled: record.is_enabled
    });
  };

  return (
    <PageCard title="分类管理" description="维护两级分类，三级分类会被后端拒绝。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ sort_order: 0, is_enabled: true }}>
          <Typography.Title level={5}>{editing ? `编辑分类 #${editing.id}` : '新增分类'}</Typography.Title>
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="分类标识" extra="可选，用于运营识别；留空由后端保持为空。">
            <Input />
          </Form.Item>
          <Form.Item name="cover_url" label="封面图 URL">
            <Input />
          </Form.Item>
          <Form.Item name="parent_id" label="父级分类 ID" extra="留空表示一级分类；父级只能是一级分类，三级分类会被后端拒绝。">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="sort_order" label="排序值">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={saving}>
              {editing ? '更新分类' : '保存分类'}
            </Button>
            <Button onClick={resetForm}>清空表单</Button>
          </Space>
        </Form>
        <Table
          loading={loading}
          rowKey="id"
          dataSource={items}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 80 },
            { title: '分类名称', dataIndex: 'name' },
            { title: '分类标识', dataIndex: 'slug', render: (value) => value ?? '-' },
            { title: '父级 ID', dataIndex: 'parent_id', render: (value) => value ?? '-' },
            { title: '层级', dataIndex: 'level' },
            { title: '排序', dataIndex: 'sort_order' },
            {
              title: '状态',
              dataIndex: 'is_enabled',
              render: (value) => <Tag color={value ? 'success' : 'default'}>{value ? '已启用' : '未启用'}</Tag>
            },
            {
              title: '操作',
              width: 100,
              render: (_, record) => (
                <Button size="small" onClick={() => editCategory(record)}>
                  编辑
                </Button>
              )
            }
          ]}
        />
      </Space>
    </PageCard>
  );
}
