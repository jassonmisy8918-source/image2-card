import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Select, Space, Switch, Table, Tag, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { fetchRewardRule, fetchRewardRules, saveRewardRule } from '@/api/reward';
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
  const [loading, setLoading] = useState(false);
  const [rules, setRules] = useState<RewardRule[]>([]);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedRule, setSavedRule] = useState<RewardRule | null>(null);

  const fillRule = (rule: RewardRule): void => {
    setSavedRule(rule);
    form.setFieldsValue({
      type: rule.type,
      is_enabled: rule.is_enabled,
      diamonds: rule.diamonds,
      trigger_conditions: stringifyJsonField(rule.trigger_conditions),
      claim_limits: stringifyJsonField(rule.claim_limits)
    });
  };

  const loadRules = async (): Promise<void> => {
    setLoading(true);
    try {
      const items = await fetchRewardRules();
      setRules(items);
      if (!savedRule && items[0]) {
        fillRule(items[0]);
      }
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Failed to load reward rules'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRules();
  }, []);

  const handleTypeChange = async (type: RewardRuleType): Promise<void> => {
    const cachedRule = rules.find((rule) => rule.type === type);
    if (cachedRule) {
      fillRule(cachedRule);
      return;
    }

    try {
      fillRule(await fetchRewardRule(type));
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Failed to load reward rule'));
    }
  };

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

      setRules((current) => {
        const next = current.filter((item) => item.type !== rule.type);
        return [...next, rule].sort((left, right) => rewardRuleTypes.indexOf(left.type) - rewardRuleTypes.indexOf(right.type));
      });
      fillRule(rule);
      setSaveStatus('Reward rule saved');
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
              onChange={(type) => void handleTypeChange(type)}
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
        <Table
          loading={loading}
          rowKey="type"
          dataSource={rules}
          pagination={false}
          columns={[
            { title: 'Rule type', dataIndex: 'type' },
            {
              title: 'Enabled',
              dataIndex: 'is_enabled',
              render: (value: boolean) => <Tag color={value ? 'success' : 'default'}>{value ? 'Yes' : 'No'}</Tag>
            },
            { title: 'Diamonds', dataIndex: 'diamonds' },
            {
              title: 'Action',
              render: (_, record) => (
                <Button size="small" onClick={() => fillRule(record)}>
                  Edit
                </Button>
              )
            }
          ]}
        />
      </Space>
    </PageCard>
  );
}
