import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, Space, Switch, Tag, message } from 'antd';

import { fetchCosConfig, saveCosConfig } from '@/api/config';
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

  useEffect(() => {
    void (async () => {
      try {
        const config = await fetchCosConfig();
        if (!config) {
          return;
        }

        setSavedConfig(config);
        form.setFieldsValue({
          secret_id: config.secret_id,
          secret_key: undefined,
          bucket: config.bucket,
          region: config.region,
          cdn_domain: config.cdn_domain ?? undefined,
          upload_dir: config.upload_dir,
          result_dir: config.result_dir ?? undefined,
          signed_url_ttl_seconds: config.signed_url_ttl_seconds ?? undefined,
          is_enabled: config.is_enabled
        });
      } catch (error) {
        setSaveError(getApiErrorMessage(error, '加载 COS 配置失败'));
      }
    })();
  }, [form]);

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
        result_dir: normalizeOptionalString(values.result_dir),
        signed_url_ttl_seconds: values.signed_url_ttl_seconds ? Number(values.signed_url_ttl_seconds) : undefined,
        is_enabled: Boolean(values.is_enabled)
      });

      setSavedConfig(config);
      setSaveStatus('COS 配置已保存');
      form.setFieldsValue({
        secret_id: config.secret_id,
        secret_key: undefined,
        bucket: config.bucket,
        region: config.region,
        cdn_domain: config.cdn_domain ?? undefined,
        upload_dir: config.upload_dir,
        result_dir: config.result_dir ?? undefined,
        signed_url_ttl_seconds: config.signed_url_ttl_seconds ?? undefined,
        is_enabled: config.is_enabled
      });
      message.success('COS 配置已保存');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '保存 COS 配置失败');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="COS 配置" description="配置服务端对象存储参数，SecretKey 留空时不会覆盖服务端已有密钥。">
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
                  Bucket: {savedConfig.bucket}
                </span>
                <span>
                  Region: {savedConfig.region}
                </span>
                <span>
                  上传/结果目录: {savedConfig.upload_dir} / {savedConfig.result_dir ?? '-'}
                </span>
                <span>
                  状态: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? '已启用' : '未启用'}</Tag>
                </span>
                <span>
                  SecretKey: <Tag color={savedConfig.has_secret_key ? 'success' : 'warning'}>{savedConfig.has_secret_key ? '已保存到服务端' : '未保存'}</Tag>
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
            <Input.Password autoComplete="new-password" placeholder="留空表示不覆盖服务端已有密钥" />
          </Form.Item>
          <Form.Item name="bucket" label="Bucket" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="region" label="Region" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="cdn_domain" label="CDN 域名">
            <Input />
          </Form.Item>
          <Form.Item name="upload_dir" label="上传目录">
            <Input />
          </Form.Item>
          <Form.Item name="result_dir" label="结果图目录">
            <Input placeholder="例如：results，留空表示以后端默认值为准" />
          </Form.Item>
          <Form.Item name="signed_url_ttl_seconds" label="签名 URL 有效期（秒）">
            <Input />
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
