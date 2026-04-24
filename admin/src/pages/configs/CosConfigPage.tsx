import { useState } from 'react';

import { Alert, Button, Form, Input, Space, Switch, Tag, message } from 'antd';

import { saveCosConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { CosConfig, CosConfigPayload } from '@/types/config';

import { normalizeOptionalString } from './formHelpers';

export function CosConfigPage(): JSX.Element {
  const [form] = Form.useForm<CosConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<CosConfig | null>(null);

  const submit = async (values: CosConfigPayload): Promise<void> => {
    setSaving(true);
    setSaveStatus(null);
    setSaveError(null);

    try {
      const config = await saveCosConfig({
        secret_id: values.secret_id,
        secret_key: normalizeOptionalString(values.secret_key),
        bucket: values.bucket,
        region: values.region,
        cdn_domain: normalizeOptionalString(values.cdn_domain),
        upload_dir: normalizeOptionalString(values.upload_dir),
        is_enabled: Boolean(values.is_enabled)
      });

      setSavedConfig(config);
      setSaveStatus('COS config saved');
      form.setFieldsValue({
        secret_id: config.secret_id,
        secret_key: undefined,
        bucket: config.bucket,
        region: config.region,
        cdn_domain: config.cdn_domain ?? undefined,
        upload_dir: config.upload_dir,
        is_enabled: config.is_enabled
      });
      message.success('COS config saved');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Failed to save COS config');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="Tencent COS" description="COS credentials are sent to the backend and stored encrypted there.">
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
                  Bucket: {savedConfig.bucket}
                </span>
                <span>
                  Region: {savedConfig.region}
                </span>
                <span>
                  Enabled: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? 'Yes' : 'No'}</Tag>
                </span>
                <span>
                  Secret key: <Tag color={savedConfig.has_secret_key ? 'success' : 'warning'}>{savedConfig.has_secret_key ? 'Stored on server' : 'Missing'}</Tag>
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ upload_dir: 'uploads', is_enabled: false }}>
          <Form.Item name="secret_id" label="SecretId" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="secret_key" label="SecretKey">
            <Input.Password autoComplete="new-password" placeholder="Leave empty to keep the stored key" />
          </Form.Item>
          <Form.Item name="bucket" label="Bucket" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="region" label="Region" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="cdn_domain" label="CDN domain">
            <Input />
          </Form.Item>
          <Form.Item name="upload_dir" label="Upload directory">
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
