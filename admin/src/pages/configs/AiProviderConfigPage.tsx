import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Space, Switch, Tag, message } from 'antd';

import { fetchAiProviderConfig, saveAiProviderConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { AiProviderConfig, AiProviderConfigPayload } from '@/types/config';

import { normalizeOptionalString, parseJsonField, stringifyJsonField } from './formHelpers';

const { TextArea } = Input;

interface AiProviderConfigFormValues extends Omit<AiProviderConfigPayload, 'extra'> {
  extra?: string;
}

export function AiProviderConfigPage(): JSX.Element {
  const [form] = Form.useForm<AiProviderConfigFormValues>();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<AiProviderConfig | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const config = await fetchAiProviderConfig();
        if (!config) {
          return;
        }

        setSavedConfig(config);
        form.setFieldsValue({
          name: config.name,
          base_url: config.base_url,
          api_key: undefined,
          model: config.model,
          endpoint_path: config.endpoint_path,
          timeout_seconds: config.timeout_seconds,
          retry_times: config.retry_times,
          max_concurrency: config.max_concurrency ?? undefined,
          request_image_size: config.request_image_size ?? undefined,
          request_quality: config.request_quality ?? undefined,
          is_enabled: config.is_enabled,
          extra: stringifyJsonField(config.extra)
        });
      } catch (error) {
        setSaveError(getApiErrorMessage(error, '加载 AI 配置失败'));
      }
    })();
  }, [form]);

  const submit = async (values: AiProviderConfigFormValues): Promise<void> => {
    setSaving(true);
    setSaveStatus(null);
    setSaveError(null);

    try {
      const config = await saveAiProviderConfig({
        name: normalizeOptionalString(values.name),
        base_url: values.base_url,
        api_key: normalizeOptionalString(values.api_key),
        model: values.model,
        endpoint_path: normalizeOptionalString(values.endpoint_path),
        timeout_seconds: Number(values.timeout_seconds ?? 60),
        retry_times: Number(values.retry_times ?? 1),
        max_concurrency: values.max_concurrency ? Number(values.max_concurrency) : undefined,
        request_image_size: normalizeOptionalString(values.request_image_size),
        request_quality: normalizeOptionalString(values.request_quality),
        is_enabled: Boolean(values.is_enabled),
        extra: parseJsonField(values.extra)
      });

      setSavedConfig(config);
      setSaveStatus('AI 配置已保存');
      form.setFieldsValue({
        name: config.name,
        base_url: config.base_url,
        api_key: undefined,
        model: config.model,
        endpoint_path: config.endpoint_path,
        timeout_seconds: config.timeout_seconds,
        retry_times: config.retry_times,
        max_concurrency: config.max_concurrency ?? undefined,
        request_image_size: config.request_image_size ?? undefined,
        request_quality: config.request_quality ?? undefined,
        is_enabled: config.is_enabled,
        extra: stringifyJsonField(config.extra)
      });
      message.success('AI 配置已保存');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '保存 AI 配置失败');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="AI 配置" description="配置 OpenAI 兼容图片生成服务，API Key 留空时不会覆盖服务端已有密钥。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {saveStatus ? <Alert type="success" showIcon message={saveStatus} /> : null}
        {saveError ? <Alert type="error" showIcon message={saveError} /> : null}
        {savedConfig ? (
          <Alert
            type="info"
            showIcon
            message="当前服务端配置"
            description={(
              <Space direction="vertical" size="small">
                <span>
                  Base URL: {savedConfig.base_url}
                </span>
                <span>
                  模型: {savedConfig.model}
                </span>
                <span>
                  图片规格: {savedConfig.request_image_size ?? '-'} / {savedConfig.request_quality ?? '-'}
                </span>
                <span>
                  状态: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? '已启用' : '未启用'}</Tag>
                </span>
                <span>
                  API Key: <Tag color={savedConfig.has_api_key ? 'success' : 'warning'}>{savedConfig.has_api_key ? '已保存到服务端' : '未保存'}</Tag>
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          initialValues={{ name: 'default', endpoint_path: '/v1/images/generations', timeout_seconds: 60, retry_times: 1, is_enabled: false }}
        >
          <Form.Item name="name" label="配置名称">
            <Input placeholder="default" />
          </Form.Item>
          <Form.Item name="base_url" label="Base URL" rules={[{ required: true }]}>
            <Input placeholder="https://api.openai.com" />
          </Form.Item>
          <Form.Item name="api_key" label="API Key">
            <Input.Password autoComplete="new-password" placeholder="留空表示不覆盖服务端已有密钥" />
          </Form.Item>
          <Form.Item name="model" label="模型" rules={[{ required: true }]}>
            <Input placeholder="gpt-image-1 或兼容模型" />
          </Form.Item>
          <Form.Item name="endpoint_path" label="接口路径">
            <Input />
          </Form.Item>
          <Form.Item name="timeout_seconds" label="超时时间（秒）">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="retry_times" label="重试次数">
            <InputNumber min={0} max={10} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="max_concurrency" label="最大并发">
            <InputNumber min={1} max={50} style={{ width: '100%' }} placeholder="留空表示以后端默认值为准" />
          </Form.Item>
          <Form.Item name="request_image_size" label="默认图片尺寸">
            <Input placeholder="例如：1024x1024，留空表示以后端默认值为准" />
          </Form.Item>
          <Form.Item name="request_quality" label="默认图片质量">
            <Input placeholder="例如：standard / high，留空表示以后端默认值为准" />
          </Form.Item>
          <Form.Item name="extra" label="扩展 JSON">
            <TextArea rows={4} placeholder='{"quality":"high"}' />
          </Form.Item>
          <Form.Item name="is_enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            保存配置
          </Button>
        </Form>
      </Space>
    </PageCard>
  );
}
