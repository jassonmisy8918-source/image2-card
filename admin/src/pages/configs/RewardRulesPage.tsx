import { useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Select, Space, Switch, Tag, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { saveRewardRule } from '@/api/reward';
import { PageCard } from '@/components/PageCard';
import type { RewardRule, RewardRulePayload, RewardRuleType } from '@/types/reward';
import { rewardRuleTypes } from '@/types/reward';

import { parseJsonField, stringifyJsonField } from './formHelpers';

const { TextArea } = Input;

interface RewardRuleFormValues extends Omit<RewardRulePayload, 'trigger_conditions' | 'claim_limits'> {
  type: RewardRuleType;
  trigger_conditions?: string;
  claim_limits?: string;
}

export function RewardRulesPage(): JSX.Element {
  const [form] = Form.useForm<RewardRuleFormValues>();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedRule, setSavedRule] = useState<RewardRule | null>(null);

  const submit = async (values: RewardRuleFormValues): Promise<void> => {
    setSaving(true);
    setSaveStatus(null);
    setSaveError(null);

    try {
      const rule = await saveRewardRule(values.type, {
        is_enabled: Boolean(values.is_enabled),
        diamonds: Number(values.diamonds ?? 0),
        trigger_conditions: parseJsonField(values.trigger_conditions),
        claim_limits: parseJsonField(values.claim_limits)
      });

      setSavedRule(rule);
      setSaveStatus('Reward rule saved');
      form.setFieldsValue({
        type: rule.type,
        is_enabled: rule.is_enabled,
        diamonds: rule.diamonds,
        trigger_conditions: stringifyJsonField(rule.trigger_conditions),
        claim_limits: stringifyJsonField(rule.claim_limits)
      });
      message.success('Reward rule saved');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Failed to save reward rule');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="Reward Rules" description="Toggle and limit all diamond gift scenarios.">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {saveStatus ? <Alert type="success" showIcon message={saveStatus} /> : null}
        {saveError ? <Alert type="error" showIcon message={saveError} /> : null}
        {savedRule ? (
          <Alert
            type="info"
            showIcon
            message="Saved reward rule"
            description={(
              <Space direction="vertical" size="small">
                <span>
                  Rule type: {savedRule.type}
                </span>
                <span>
                  Enabled: <Tag color={savedRule.is_enabled ? 'success' : 'default'}>{savedRule.is_enabled ? 'Yes' : 'No'}</Tag>
                </span>
                <span>
                  Diamonds: {savedRule.diamonds}
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ type: 'registration', is_enabled: false, diamonds: 0 }}>
          <Form.Item name="type" label="Rule type" rules={[{ required: true }]}>
            <Select
              options={rewardRuleTypes.map((type) => ({
                value: type,
                label: type === 'ad'
                  ? 'Rewarded video ad'
                  : type === 'first_generation'
                    ? 'First generation'
                    : type === 'first_recharge'
                      ? 'First recharge'
                      : type === 'invite'
                        ? 'Invite'
                        : 'Registration'
              }))}
            />
          </Form.Item>
          <Form.Item name="is_enabled" label="Enabled" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="diamonds" label="Gift diamonds">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="trigger_conditions" label="Trigger conditions JSON">
            <TextArea rows={4} placeholder='{"once":true}' />
          </Form.Item>
          <Form.Item name="claim_limits" label="Claim limits JSON">
            <TextArea rows={4} placeholder='{"per_user":1}' />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            Save
          </Button>
        </Form>
      </Space>
    </PageCard>
  );
}
