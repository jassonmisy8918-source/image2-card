import { useEffect, useState } from 'react';

import { Button, Form, Input, InputNumber, Space, Switch, Table, Tag, Typography, message } from 'antd';

import { fetchImageTypes, saveImageType } from '@/api/catalog';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { JsonValue } from '@/types/api';
import type { ImageType, ImageTypePayload } from '@/types/catalog';

const { TextArea } = Input;

function parseJsonField(value: unknown): JsonValue | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value !== 'string') {
    return value as JsonValue;
  }

  return JSON.parse(value) as JsonValue;
}

function normalizeOutputParams(value: unknown): JsonValue | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value !== 'string') {
    return value as JsonValue;
  }

  try {
    return JSON.parse(value) as JsonValue;
  } catch {
    return value as JsonValue;
  }
}

export function ImageTypesPage(): JSX.Element {
  const [form] = Form.useForm<ImageTypePayload & { output_params?: string }>();
  const [items, setItems] = useState<ImageType[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async (): Promise<void> => {
    setLoading(true);
    try {
      const result = await fetchImageTypes();
      setItems(
        result.data.map((item) => ({
          ...item,
          output_params: normalizeOutputParams(item.output_params)
        }))
      );
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Failed to load image types'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (values: ImageTypePayload & { output_params?: string }): Promise<void> => {
    try {
      const outputParams = parseJsonField(values.output_params);

      await saveImageType({
        ...values,
        category_id: Number(values.category_id),
        price_diamonds: Number(values.price_diamonds),
        sort_order: Number(values.sort_order ?? 0),
        output_params: outputParams,
        is_enabled: Boolean(values.is_enabled)
      });
      message.success('Image type saved');
      form.resetFields();
      await load();
    } catch (error) {
      const errorMessage = error instanceof SyntaxError ? 'Output params must be valid JSON' : getApiErrorMessage(error, 'Failed to save image type');
      message.error(errorMessage);
    }
  };

  return (
    <PageCard title="Image Types" description="Manage prompt templates, example images, pricing, output params, and shelf status.">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ price_diamonds: 1, sort_order: 0, is_enabled: true }}>
          <Typography.Title level={5}>Create image type</Typography.Title>
          <Form.Item name="category_id" label="Category ID" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="example_image_url" label="Example image URL">
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <TextArea rows={3} />
          </Form.Item>
          <Form.Item name="price_diamonds" label="Price in diamonds" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="prompt_template" label="Prompt template" rules={[{ required: true }]}>
            <TextArea rows={5} />
          </Form.Item>
          <Form.Item name="output_params" label="Output params JSON">
            <TextArea rows={4} placeholder='{"size":"1024x1024"}' />
          </Form.Item>
          <Form.Item name="sort_order" label="Sort order">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_enabled" label="Published" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            Save image type
          </Button>
        </Form>
        <Table
          loading={loading}
          rowKey="id"
          dataSource={items}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 80 },
            { title: 'Name', dataIndex: 'name' },
            { title: 'Category', dataIndex: 'category_id' },
            { title: 'Price', dataIndex: 'price_diamonds' },
            {
              title: 'Output params',
              dataIndex: 'output_params',
              render: (value) => (value === undefined ? '-' : <Typography.Text code>{JSON.stringify(value)}</Typography.Text>)
            },
            {
              title: 'Published',
              dataIndex: 'is_enabled',
              render: (value) => <Tag color={value ? 'success' : 'default'}>{value ? 'Published' : 'Hidden'}</Tag>
            }
          ]}
        />
      </Space>
    </PageCard>
  );
}
