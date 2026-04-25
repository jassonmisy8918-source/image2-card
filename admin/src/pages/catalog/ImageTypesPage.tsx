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
      message.error(getApiErrorMessage(error, '加载图片类型失败'));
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
      message.success('图片类型已保存');
      form.resetFields();
      await load();
    } catch (error) {
      const errorMessage = error instanceof SyntaxError ? '输出参数必须是有效 JSON' : getApiErrorMessage(error, '保存图片类型失败');
      message.error(errorMessage);
    }
  };

  return (
    <PageCard title="图片类型" description="维护生成模板、示例图、钻石价格、输出参数和上架状态。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ price_diamonds: 1, sort_order: 0, is_enabled: true }}>
          <Typography.Title level={5}>新增图片类型</Typography.Title>
          <Form.Item name="category_id" label="分类 ID" rules={[{ required: true, message: '请输入分类 ID' }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="name" label="类型名称" rules={[{ required: true, message: '请输入类型名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="example_image_url" label="示例图 URL">
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <TextArea rows={3} />
          </Form.Item>
          <Form.Item name="price_diamonds" label="消耗钻石" rules={[{ required: true, message: '请输入消耗钻石数' }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="prompt_template" label="Prompt 模板" rules={[{ required: true, message: '请输入 Prompt 模板' }]}>
            <TextArea rows={5} />
          </Form.Item>
          <Form.Item name="output_params" label="输出参数 JSON">
            <TextArea rows={4} placeholder='{"size":"1024x1024"}' />
          </Form.Item>
          <Form.Item name="sort_order" label="排序值">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_enabled" label="上架" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            保存图片类型
          </Button>
        </Form>
        <Table
          loading={loading}
          rowKey="id"
          dataSource={items}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 80 },
            { title: '类型名称', dataIndex: 'name' },
            { title: '分类 ID', dataIndex: 'category_id' },
            { title: '消耗钻石', dataIndex: 'price_diamonds' },
            {
              title: '输出参数',
              dataIndex: 'output_params',
              render: (value) => (value === undefined ? '-' : <Typography.Text code>{JSON.stringify(value)}</Typography.Text>)
            },
            {
              title: '状态',
              dataIndex: 'is_enabled',
              render: (value) => <Tag color={value ? 'success' : 'default'}>{value ? '已上架' : '已隐藏'}</Tag>
            }
          ]}
        />
      </Space>
    </PageCard>
  );
}
