import { useEffect, useState } from 'react';

import { Button, Form, Input, InputNumber, Space, Switch, Table, Tag, Typography, message } from 'antd';

import { fetchCategories, saveCategory } from '@/api/catalog';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { Category, CategoryPayload } from '@/types/catalog';

export function CategoriesPage(): JSX.Element {
  const [form] = Form.useForm<CategoryPayload>();
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async (): Promise<void> => {
    setLoading(true);
    try {
      const result = await fetchCategories();
      setItems(result.data);
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Failed to load categories'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (values: CategoryPayload): Promise<void> => {
    try {
      await saveCategory({
        ...values,
        parent_id: values.parent_id ?? null,
        sort_order: Number(values.sort_order ?? 0),
        is_enabled: Boolean(values.is_enabled)
      });
      message.success('Category saved');
      form.resetFields();
      await load();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Failed to save category'));
    }
  };

  return (
    <PageCard title="Categories" description="Category depth is capped at two levels.">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ sort_order: 0, is_enabled: true }}>
          <Typography.Title level={5}>Create category</Typography.Title>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="parent_id" label="Parent category ID" extra="Leave empty for level 1. Parent must be level 1; level 3 is rejected by the API.">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="sort_order" label="Sort order">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_enabled" label="Enabled" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            Save category
          </Button>
        </Form>
        <Table
          loading={loading}
          rowKey="id"
          dataSource={items}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 80 },
            { title: 'Name', dataIndex: 'name' },
            { title: 'Parent', dataIndex: 'parent_id', render: (value) => value ?? '-' },
            { title: 'Level', dataIndex: 'level' },
            { title: 'Sort', dataIndex: 'sort_order' },
            {
              title: 'Enabled',
              dataIndex: 'is_enabled',
              render: (value) => <Tag color={value ? 'success' : 'default'}>{value ? 'Enabled' : 'Disabled'}</Tag>
            }
          ]}
        />
      </Space>
    </PageCard>
  );
}
