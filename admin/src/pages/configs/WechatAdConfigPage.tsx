import { useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Space, Switch, Tag, message } from 'antd';

import { saveWechatAdConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { WechatAdConfig, WechatAdConfigPayload } from '@/types/config';

export function WechatAdConfigPage(): JSX.Element {
  const [form] = Form.useForm<WechatAdConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<WechatAdConfig | null>(null);

  const submit = async (values: WechatAdConfigPayload): Promise<void> => {
    setSaving(true);
    setSaveStatus(null);
    setSaveError(null);

    try {
      const config = await saveWechatAdConfig({
        app_id: values.app_id,
        rewarded_video_ad_unit_id: values.rewarded_video_ad_unit_id,
        reward_diamonds: Number(values.reward_diamonds ?? 0),
        daily_limit: Number(values.daily_limit ?? 0),
        is_enabled: Boolean(values.is_enabled)
      });

      setSavedConfig(config);
      setSaveStatus('WeChat ad config saved');
      form.setFieldsValue({
        app_id: config.app_id,
        rewarded_video_ad_unit_id: config.rewarded_video_ad_unit_id,
        reward_diamonds: config.reward_diamonds,
        daily_limit: config.daily_limit,
        is_enabled: config.is_enabled
      });
      message.success('WeChat ad config saved');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Failed to save WeChat ad config');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="WeChat Rewarded Video" description="Configure rewarded video ad unit and daily reward limit.">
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
                  AppID: {savedConfig.app_id}
                </span>
                <span>
                  Reward diamonds: {savedConfig.reward_diamonds}
                </span>
                <span>
                  Daily limit: {savedConfig.daily_limit}
                </span>
                <span>
                  Enabled: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? 'Yes' : 'No'}</Tag>
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ reward_diamonds: 0, daily_limit: 0, is_enabled: false }}>
          <Form.Item name="app_id" label="Mini Program AppID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="rewarded_video_ad_unit_id" label="Ad unit ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="reward_diamonds" label="Reward diamonds">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="daily_limit" label="Daily limit">
            <InputNumber min={0} style={{ width: '100%' }} />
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
