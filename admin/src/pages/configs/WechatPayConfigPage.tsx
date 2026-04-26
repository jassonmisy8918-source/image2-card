import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, Space, Switch, Tag, message } from 'antd';

import { downloadWechatPayCertificate, fetchWechatPayConfig, saveWechatPayConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { WechatPayCertificateDownloadResult, WechatPayConfig, WechatPayConfigPayload } from '@/types/config';

import { ConfigValidationHint } from './ConfigValidationHint';
import { normalizeOptionalString } from './formHelpers';

const MASKED_PEM_VALUE = '[configured_pem]';

function editablePrivateKeyPath(config: WechatPayConfig): string | undefined {
  return config.private_key_path && config.private_key_path !== MASKED_PEM_VALUE ? config.private_key_path : undefined;
}

export function WechatPayConfigPage(): JSX.Element {
  const [form] = Form.useForm<WechatPayConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [downloadingCertificate, setDownloadingCertificate] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<WechatPayConfig | null>(null);
  const [certificateResult, setCertificateResult] = useState<WechatPayCertificateDownloadResult | null>(null);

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
          private_key_path: editablePrivateKeyPath(config),
          platform_certificate_path: config.platform_certificate_path ?? undefined,
          notify_url: config.notify_url,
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
        is_enabled: Boolean(values.is_enabled)
      });

      setSavedConfig(config);
      setSaveStatus('微信支付配置已保存');
      form.setFieldsValue({
        mch_id: config.mch_id,
        app_id: config.app_id,
        api_v3_key: undefined,
        certificate_serial_no: config.certificate_serial_no ?? undefined,
        private_key_path: editablePrivateKeyPath(config),
        platform_certificate_path: config.platform_certificate_path ?? undefined,
        notify_url: config.notify_url,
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
      setCertificateResult(result);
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
        <ConfigValidationHint
          configName="微信支付"
          serverCheckKey="wechat_pay"
          auditAction="API v3 Key 状态、商户私钥、平台证书、回调地址和证书下载"
        />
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
                  商户私钥: <Tag color={savedConfig.has_private_key ? 'success' : 'warning'}>{savedConfig.has_private_key ? '已配置' : '未配置'}</Tag>
                </span>
                <span>
                  平台证书: <Tag color={savedConfig.platform_certificate_path ? 'success' : 'warning'}>{savedConfig.platform_certificate_path ? '已配置' : '未配置'}</Tag>
                </span>
              </Space>
            )}
          />
        ) : null}
        {certificateResult ? (
          <Alert
            type="success"
            showIcon
            message={`最近下载平台证书：${certificateResult.platform_certificate_serial_no}`}
            description={(
              <Space direction="vertical" size="small">
                <span>主证书路径: {certificateResult.platform_certificate_path}</span>
                {(certificateResult.certificates ?? []).map((certificate) => (
                  <span key={certificate.serial_no}>
                    {certificate.serial_no}: {certificate.effective_time ?? '-'} 至 {certificate.expire_time ?? '-'}
                  </span>
                ))}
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
          <Form.Item
            name="private_key_path"
            label="商户私钥路径/PEM"
            extra="留空表示不覆盖已保存的私钥；如果服务端保存的是 PEM 明文，回显时只显示已配置状态，不写回表单。"
          >
            <Input placeholder="/secure/path/apiclient_key.pem" />
          </Form.Item>
          <Form.Item name="platform_certificate_path" label="平台证书路径/PEM">
            <Input placeholder="/secure/path/platform_cert.pem" />
          </Form.Item>
          <Form.Item name="notify_url" label="支付回调 URL" rules={[{ required: true }]}>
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
