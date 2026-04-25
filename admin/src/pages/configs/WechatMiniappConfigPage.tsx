import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Space, Switch, Tag, message } from 'antd';

import { fetchWechatMiniappConfig, saveWechatMiniappConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { WechatMiniappConfig, WechatMiniappConfigPayload } from '@/types/config';

import { normalizeOptionalString } from './formHelpers';

export function WechatMiniappConfigPage(): JSX.Element {
  const [form] = Form.useForm<WechatMiniappConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [savedConfig, setSavedConfig] = useState<WechatMiniappConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const config = await fetchWechatMiniappConfig();
        setSavedConfig(config);
        if (config) {
          form.setFieldsValue({
            app_id: config.app_id,
            app_secret: undefined,
            is_enabled: config.is_enabled,
            allow_mock_login: config.allow_mock_login,
            session_ttl_days: config.session_ttl_days ?? undefined
          });
        }
      } catch (loadError) {
        setError(getApiErrorMessage(loadError, '加载微信小程序配置失败'));
      }
    })();
  }, [form]);

  const submit = async (values: WechatMiniappConfigPayload): Promise<void> => {
    setSaving(true);
    setError(null);

    try {
      const config = await saveWechatMiniappConfig({
        app_id: values.app_id,
        app_secret: normalizeOptionalString(values.app_secret),
        is_enabled: Boolean(values.is_enabled),
        allow_mock_login: Boolean(values.allow_mock_login),
        session_ttl_days: values.session_ttl_days ? Number(values.session_ttl_days) : undefined
      });

      setSavedConfig(config);
      form.setFieldsValue({
        app_id: config.app_id,
        app_secret: undefined,
        is_enabled: config.is_enabled,
        allow_mock_login: config.allow_mock_login,
        session_ttl_days: config.session_ttl_days ?? undefined
      });
      message.success('微信小程序配置已保存');
    } catch (saveError) {
      const errorMessage = getApiErrorMessage(saveError, '保存微信小程序配置失败');
      setError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="微信小程序配置" description="配置服务端调用 jscode2session 所需的 AppID 和 AppSecret。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {error ? <Alert type="error" showIcon message={error} /> : null}
        <Alert
          type="info"
          showIcon
          message="密钥留空不覆盖"
          description="AppSecret 只在提交时发送到后端，页面不会写入浏览器 storage；回显时只展示是否已保存。"
        />
        {savedConfig ? (
          <Alert
            type="success"
            showIcon
            message="当前服务端配置"
            description={(
              <Space size="middle" wrap>
                <span>AppID: {savedConfig.app_id || '-'}</span>
                <Tag color={savedConfig.has_app_secret ? 'success' : 'warning'}>
                  {savedConfig.has_app_secret ? 'AppSecret 已保存' : 'AppSecret 未保存'}
                </Tag>
                <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>
                  {savedConfig.is_enabled ? '已启用微信登录' : '未启用微信登录'}
                </Tag>
                <Tag color={savedConfig.allow_mock_login ? 'warning' : 'default'}>
                  {savedConfig.allow_mock_login ? '允许模拟登录' : '不允许模拟登录'}
                </Tag>
                <span>会话有效期: {savedConfig.session_ttl_days ?? '-'} 天</span>
              </Space>
            )}
          />
        ) : null}

        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ is_enabled: false, allow_mock_login: false }}>
          <Form.Item name="app_id" label="小程序 AppID" rules={[{ required: true }]}>
            <Input autoComplete="off" placeholder="wx..." />
          </Form.Item>
          <Form.Item name="app_secret" label="小程序 AppSecret">
            <Input.Password autoComplete="new-password" placeholder="留空表示不覆盖服务端已有密钥" />
          </Form.Item>
          <Form.Item name="is_enabled" label="启用微信登录" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="allow_mock_login" label="允许模拟登录" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="session_ttl_days" label="登录会话有效期（天）">
            <InputNumber min={1} max={365} style={{ width: '100%' }} placeholder="留空表示以后端默认值为准" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            保存配置
          </Button>
        </Form>
      </Space>
    </PageCard>
  );
}
