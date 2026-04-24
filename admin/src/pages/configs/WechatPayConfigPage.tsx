import { useState } from 'react';

import { Alert, Button, Form, Input, Space, Switch, Tag, message } from 'antd';

import { saveWechatPayConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { WechatPayConfig, WechatPayConfigPayload } from '@/types/config';

import { normalizeOptionalString } from './formHelpers';

export function WechatPayConfigPage(): JSX.Element {
  const [form] = Form.useForm<WechatPayConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<WechatPayConfig | null>(null);

  const submit = async (values: WechatPayConfigPayload): Promise<void> => {
    setSaving(true);
    setSaveStatus(null);
    setSaveError(null);

    try {
      const config = await saveWechatPayConfig({
        mch_id: values.mch_id,
        app_id: values.app_id,
        api_v3_key: normalizeOptionalString(values.api_v3_key),
        certificate_serial_no: normalizeOptionalString(values.certificate_serial_no),
        private_key_path: normalizeOptionalString(values.private_key_path),
        notify_url: values.notify_url,
        is_enabled: Boolean(values.is_enabled)
      });

      setSavedConfig(config);
      setSaveStatus('WeChat Pay config saved');
      form.setFieldsValue({
        mch_id: config.mch_id,
        app_id: config.app_id,
        api_v3_key: undefined,
        certificate_serial_no: config.certificate_serial_no ?? undefined,
        private_key_path: config.private_key_path ?? undefined,
        notify_url: config.notify_url,
        is_enabled: config.is_enabled
      });
      message.success('WeChat Pay config saved');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Failed to save WeChat Pay config');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="WeChat Pay" description="Configure merchant API v3 settings and callback URL.">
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
                  Merchant ID: {savedConfig.mch_id}
                </span>
                <span>
                  AppID: {savedConfig.app_id}
                </span>
                <span>
                  Enabled: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? 'Yes' : 'No'}</Tag>
                </span>
                <span>
                  API v3 key: <Tag color={savedConfig.has_api_v3_key ? 'success' : 'warning'}>{savedConfig.has_api_v3_key ? 'Stored on server' : 'Missing'}</Tag>
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ is_enabled: false }}>
          <Form.Item name="mch_id" label="Merchant ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="app_id" label="Mini Program AppID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="api_v3_key" label="API v3 Key">
            <Input.Password autoComplete="new-password" placeholder="Leave empty to keep the stored key" />
          </Form.Item>
          <Form.Item name="certificate_serial_no" label="Certificate serial number">
            <Input />
          </Form.Item>
          <Form.Item name="private_key_path" label="Merchant private key path">
            <Input placeholder="/secure/path/apiclient_key.pem" />
          </Form.Item>
          <Form.Item name="notify_url" label="Notify URL" rules={[{ required: true }]}>
            <Input />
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
