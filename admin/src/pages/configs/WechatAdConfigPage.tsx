import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Space, Switch, Tag, message } from 'antd';

import { fetchWechatAdConfig, saveWechatAdConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { WechatAdConfig, WechatAdConfigPayload } from '@/types/config';

export function WechatAdConfigPage(): JSX.Element {
  const [form] = Form.useForm<WechatAdConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<WechatAdConfig | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const config = await fetchWechatAdConfig();
        if (!config) {
          return;
        }

        setSavedConfig(config);
        form.setFieldsValue({
          app_id: config.app_id,
          rewarded_video_ad_unit_id: config.rewarded_video_ad_unit_id,
          reward_diamonds: config.reward_diamonds,
          daily_limit: config.daily_limit,
          cooldown_seconds: config.cooldown_seconds ?? undefined,
          is_enabled: config.is_enabled
        });
      } catch (error) {
        setSaveError(getApiErrorMessage(error, '加载微信广告配置失败'));
      }
    })();
  }, [form]);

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
        cooldown_seconds: values.cooldown_seconds ? Number(values.cooldown_seconds) : undefined,
        is_enabled: Boolean(values.is_enabled)
      });

      setSavedConfig(config);
      setSaveStatus('微信广告配置已保存');
      form.setFieldsValue({
        app_id: config.app_id,
        rewarded_video_ad_unit_id: config.rewarded_video_ad_unit_id,
        reward_diamonds: config.reward_diamonds,
        daily_limit: config.daily_limit,
        cooldown_seconds: config.cooldown_seconds ?? undefined,
        is_enabled: config.is_enabled
      });
      message.success('微信广告配置已保存');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '保存微信广告配置失败');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="微信广告配置" description="配置激励视频广告位、单次奖励钻石和每日领取上限。">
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
                  AppID: {savedConfig.app_id}
                </span>
                <span>
                  奖励钻石: {savedConfig.reward_diamonds}
                </span>
                <span>
                  每日上限: {savedConfig.daily_limit}
                </span>
                <span>
                  冷却时间: {savedConfig.cooldown_seconds ?? 0} 秒
                </span>
                <span>
                  状态: <Tag color={savedConfig.is_enabled ? 'success' : 'default'}>{savedConfig.is_enabled ? '已启用' : '未启用'}</Tag>
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ reward_diamonds: 0, daily_limit: 0, is_enabled: false }}>
          <Form.Item name="app_id" label="小程序 AppID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="rewarded_video_ad_unit_id" label="广告位 ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="reward_diamonds" label="奖励钻石">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="daily_limit" label="每日上限">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="cooldown_seconds" label="领取冷却（秒）">
            <InputNumber min={0} style={{ width: '100%' }} />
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
