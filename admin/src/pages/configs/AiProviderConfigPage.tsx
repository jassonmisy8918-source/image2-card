import { useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Space, Switch, Tag, message } from 'antd';

import { saveAiProviderConfig } from '@/api/config';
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
        is_enabled: Boolean(values.is_enabled),
        extra: parseJsonField(values.extra)
      });

      setSavedConfig(config);
      setSaveStatus('AI provider config saved');
      form.setFieldsValue({
        name: config.name,
        base_url: config.base_url,
        api_key: undefined,
        model: config.model,
        endpoint_path: config.endpoint_path,
        timeout_seconds: config.timeout_seconds,
        retry_times: config.retry_times,
        is_enabled: config.is_enabled,
        extra: stringifyJsonField(config.extra)
      });
      message.success('AI provider config saved');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Failed to save AI provider config');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="AI Provider" description="Configure an OpenAI-compatible image provider.">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {saveStatus ? <Alert type="success" showIcon message={saveStatus} /> : null}
        {saveError ? <Alert type="error" showIcon message={saveError} /> : null}
        {savedConfig ? (
          <Alert
            type="info"
            showIcon
            message="Saved configuration"
            description={(
              <Space direction="vertical" size="small">
                <span>
                  Base URL: {savedConfig.base_url}
                </span>
                <span>
                  Model: {savedConfig.model}
                </span>
                <span>
                  Enabled: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? 'Yes' : 'No'}</Tag>
                </span>
                <span>
                  API key: <Tag color={savedConfig.has_api_key ? 'success' : 'warning'}>{savedConfig.has_api_key ? 'Stored on server' : 'Missing'}</Tag>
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
          <Form.Item name="name" label="Provider name">
            <Input placeholder="default" />
          </Form.Item>
          <Form.Item name="base_url" label="Base URL" rules={[{ required: true }]}>
            <Input placeholder="https://api.openai.com" />
          </Form.Item>
          <Form.Item name="api_key" label="API Key">
            <Input.Password autoComplete="new-password" placeholder="Leave empty to keep the stored key" />
          </Form.Item>
          <Form.Item name="model" label="Model" rules={[{ required: true }]}>
            <Input placeholder="gpt-image-1 or compatible model" />
          </Form.Item>
          <Form.Item name="endpoint_path" label="Endpoint path">
            <Input />
          </Form.Item>
          <Form.Item name="timeout_seconds" label="Timeout seconds">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="retry_times" label="Retries">
            <InputNumber min={0} max={10} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="extra" label="Extra JSON">
            <TextArea rows={4} placeholder='{"quality":"high"}' />
          </Form.Item>
          <Form.Item name="is_enabled" label="Enabled" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            Save
          </Button>
        </Form>
      </Space>
    </PageCard>
  );
}
