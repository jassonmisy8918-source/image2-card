import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Select, Space, Switch, Table, Tag, message } from 'antd';

import { getApiErrorMessage } from '@/api/http';
import { fetchRewardRule, fetchRewardRules, saveRewardRule } from '@/api/reward';
import { PageCard } from '@/components/PageCard';
import type { RewardRule, RewardRulePayload, RewardRuleType } from '@/types/reward';
import { rewardRuleTypes } from '@/types/reward';

import { parseJsonField, stringifyJsonField } from './formHelpers';

const { TextArea } = Input;

const rewardRuleTypeLabels: Record<RewardRuleType, string> = {
  ad: '激励视频广告',
  first_generation: '首次生成',
  first_recharge: '首次充值',
  invite: '邀请奖励',
  registration: '注册奖励'
};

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
      message.error(getApiErrorMessage(error, '加载奖励规则失败'));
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
      message.error(getApiErrorMessage(error, '加载奖励规则失败'));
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
      setSaveStatus('奖励规则已保存');
      message.success('奖励规则已保存');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '保存奖励规则失败');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="奖励规则" description="管理注册、邀请、广告、首次生成和首次充值的钻石奖励。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {saveStatus ? <Alert type="success" showIcon message={saveStatus} /> : null}
        {saveError ? <Alert type="error" showIcon message={saveError} /> : null}
        {savedRule ? (
          <Alert
            type="info"
            showIcon
            message="当前奖励规则"
            description={(
              <Space direction="vertical" size="small">
                <span>
                  规则类型: {rewardRuleTypeLabels[savedRule.type] ?? savedRule.type}
                </span>
                <span>
                  状态: <Tag color={savedRule.is_enabled ? 'success' : 'default'}>{savedRule.is_enabled ? '已启用' : '未启用'}</Tag>
                </span>
                <span>
                  奖励钻石: {savedRule.diamonds}
                </span>
              </Space>
            )}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ type: 'registration', is_enabled: false, diamonds: 0 }}>
          <Form.Item name="type" label="规则类型" rules={[{ required: true, message: '请选择规则类型' }]}>
            <Select
              onChange={(type) => void handleTypeChange(type)}
              options={rewardRuleTypes.map((type) => ({
                value: type,
                label: rewardRuleTypeLabels[type]
              }))}
            />
          </Form.Item>
          <Form.Item name="is_enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="diamonds" label="奖励钻石">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="trigger_conditions" label="触发条件 JSON">
            <TextArea rows={4} placeholder='{"once":true}' />
          </Form.Item>
          <Form.Item name="claim_limits" label="领取限制 JSON">
            <TextArea rows={4} placeholder='{"per_user":1}' />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            保存
          </Button>
        </Form>
        <Table
          loading={loading}
          rowKey="type"
          dataSource={rules}
          pagination={false}
          columns={[
            { title: '规则类型', dataIndex: 'type', render: (type: RewardRuleType) => rewardRuleTypeLabels[type] ?? type },
            {
              title: '状态',
              dataIndex: 'is_enabled',
              render: (value: boolean) => <Tag color={value ? 'success' : 'default'}>{value ? '已启用' : '未启用'}</Tag>
            },
            { title: '奖励钻石', dataIndex: 'diamonds' },
            {
              title: '操作',
              render: (_, record) => (
                <Button size="small" onClick={() => fillRule(record)}>
                  编辑
                </Button>
              )
            }
          ]}
        />
      </Space>
    </PageCard>
  );
}
