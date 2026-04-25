import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, Space, Switch, Tag, message } from 'antd';

import { downloadWechatPayCertificate, fetchWechatPayConfig, saveWechatPayConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { WechatPayConfig, WechatPayConfigPayload } from '@/types/config';

import { normalizeOptionalString } from './formHelpers';

export function WechatPayConfigPage(): JSX.Element {
  const [form] = Form.useForm<WechatPayConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [downloadingCertificate, setDownloadingCertificate] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<WechatPayConfig | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const config = await fetchWechatPayConfig();
        if (!config) {
          return;
        }

        setSavedConfig(config);
        form.setFieldsValue({
          mch_id: config.mch_id,
          app_id: config.app_id,
          api_v3_key: undefined,
          certificate_serial_no: config.certificate_serial_no ?? undefined,
          private_key_path: config.private_key_path ?? undefined,
          platform_certificate_path: config.platform_certificate_path ?? undefined,
          notify_url: config.notify_url,
          refund_notify_url: config.refund_notify_url ?? undefined,
          order_expire_minutes: config.order_expire_minutes ?? undefined,
          is_enabled: config.is_enabled
        });
      } catch (error) {
        setSaveError(getApiErrorMessage(error, '加载微信支付配置失败'));
      }
    })();
  }, [form]);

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
        platform_certificate_path: normalizeOptionalString(values.platform_certificate_path),
        notify_url: values.notify_url,
        refund_notify_url: normalizeOptionalString(values.refund_notify_url),
        order_expire_minutes: values.order_expire_minutes ? Number(values.order_expire_minutes) : undefined,
        is_enabled: Boolean(values.is_enabled)
      });

      setSavedConfig(config);
      setSaveStatus('微信支付配置已保存');
      form.setFieldsValue({
        mch_id: config.mch_id,
        app_id: config.app_id,
        api_v3_key: undefined,
        certificate_serial_no: config.certificate_serial_no ?? undefined,
        private_key_path: config.private_key_path ?? undefined,
        platform_certificate_path: config.platform_certificate_path ?? undefined,
        notify_url: config.notify_url,
        refund_notify_url: config.refund_notify_url ?? undefined,
        order_expire_minutes: config.order_expire_minutes ?? undefined,
        is_enabled: config.is_enabled
      });
      message.success('微信支付配置已保存');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '保存微信支付配置失败');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const downloadCertificate = async (): Promise<void> => {
    setDownloadingCertificate(true);
    setSaveStatus(null);
    setSaveError(null);

    try {
      const result = await downloadWechatPayCertificate();
      const config = await fetchWechatPayConfig();
      setSavedConfig(config);
      form.setFieldValue('platform_certificate_path', result.platform_certificate_path);
      setSaveStatus(`平台证书已下载：${result.platform_certificate_serial_no}`);
      message.success('微信支付平台证书已下载');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '下载平台证书失败');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setDownloadingCertificate(false);
    }
  };

  return (
    <PageCard title="微信支付配置" description="配置微信支付 API v3 商户参数、证书路径和回调地址。">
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
                  商户号: {savedConfig.mch_id}
                </span>
                <span>
                  AppID: {savedConfig.app_id}
                </span>
                <span>
                  状态: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? '已启用' : '未启用'}</Tag>
                </span>
                <span>
                  API v3 Key: <Tag color={savedConfig.has_api_v3_key ? 'success' : 'warning'}>{savedConfig.has_api_v3_key ? '已保存到服务端' : '未保存'}</Tag>
                </span>
                <span>
                  平台证书: <Tag color={savedConfig.platform_certificate_path ? 'success' : 'warning'}>{savedConfig.platform_certificate_path ? '已配置' : '未配置'}</Tag>
                </span>
                <span>
                  订单过期: {savedConfig.order_expire_minutes ?? '-'} 分钟
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ is_enabled: false }}>
          <Form.Item name="mch_id" label="商户号" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="app_id" label="小程序 AppID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="api_v3_key" label="API v3 Key">
            <Input.Password autoComplete="new-password" placeholder="留空表示不覆盖服务端已有密钥" />
          </Form.Item>
          <Form.Item name="certificate_serial_no" label="商户证书序列号">
            <Input />
          </Form.Item>
          <Form.Item name="private_key_path" label="商户私钥路径">
            <Input placeholder="/secure/path/apiclient_key.pem" />
          </Form.Item>
          <Form.Item name="platform_certificate_path" label="平台证书路径">
            <Input placeholder="/secure/path/platform_cert.pem" />
          </Form.Item>
          <Form.Item name="notify_url" label="支付回调 URL" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="refund_notify_url" label="退款回调 URL">
            <Input placeholder="留空表示复用后端默认退款回调" />
          </Form.Item>
          <Form.Item name="order_expire_minutes" label="订单过期时间（分钟）">
            <Input />
          </Form.Item>
          <Form.Item name="is_enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={saving}>
              保存配置
            </Button>
            <Button
              onClick={() => void downloadCertificate()}
              loading={downloadingCertificate}
              disabled={!savedConfig?.is_enabled || !savedConfig.has_api_v3_key}
            >
              下载平台证书
            </Button>
          </Space>
        </Form>
      </Space>
    </PageCard>
  );
}
