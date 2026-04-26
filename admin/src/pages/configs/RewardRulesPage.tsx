import { useEffect, useState } from 'react';

import { Alert, Button, Form, Input, InputNumber, Select, Space, Switch, Table, Tag, Typography, message } from 'antd';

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

const rewardRuleDescriptions: Record<
  RewardRuleType,
  {
    scenario: string;
    triggerExample: string;
    limitExample: string;
    safety: string;
  }
> = {
  ad: {
    scenario: '用户完整观看一次激励视频广告后发放，通常需要同时校验广告回调、每日次数和重复领取。',
    triggerExample: '{"event":"rewarded_video_completed","verify_ad_callback":true}',
    limitExample: '{"per_user_daily":3,"per_ad_unit_daily":3}',
    safety: '广告奖励依赖微信广告配置页的广告位 ID、每日上限和后端回调校验；不要只相信前端观看完成事件。'
  },
  first_generation: {
    scenario: '用户首次成功完成生图任务后发放，适合做首生图引导奖励。',
    triggerExample: '{"event":"generation_succeeded","first_success_only":true}',
    limitExample: '{"per_user_lifetime":1}',
    safety: '应以后端任务成功状态为准，失败、退款或重试任务不应重复触发首生图奖励。'
  },
  first_recharge: {
    scenario: '用户首笔支付成功并到账后发放，可配合充值套餐赠送使用。',
    triggerExample: '{"event":"payment_paid","first_paid_order_only":true}',
    limitExample: '{"per_user_lifetime":1}',
    safety: '首充奖励必须以后端支付订单和微信支付回调确认结果为准，不应由小程序端自行触发。'
  },
  invite: {
    scenario: '被邀请用户完成注册或满足后端绑定条件后，给邀请人或双方发放奖励。',
    triggerExample: '{"event":"invitee_registered","reward_receiver":"inviter"}',
    limitExample: '{"per_invitee":1,"per_inviter_daily":20}',
    safety: '邀请奖励需要后端防刷：同一用户、设备、openid、手机号或异常邀请链路不得重复套利。'
  },
  registration: {
    scenario: '新用户首次注册或首次微信登录绑定成功后发放。',
    triggerExample: '{"event":"user_registered","first_login_only":true}',
    limitExample: '{"per_user_lifetime":1}',
    safety: '注册奖励必须由后端按用户唯一身份幂等发放，避免卸载重登、换端登录或重复绑定导致重复领取。'
  }
};

interface RewardRuleFormValues extends Omit<RewardRulePayload, 'trigger_conditions' | 'claim_limits'> {
  type: RewardRuleType;
  trigger_conditions?: string;
  claim_limits?: string;
}

export function RewardRulesPage(): JSX.Element {
  const [form] = Form.useForm<RewardRuleFormValues>();
  const selectedType = (Form.useWatch('type', form) ?? 'registration') as RewardRuleType;
  const selectedRuleDescription = rewardRuleDescriptions[selectedType];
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
        <Alert
          type="warning"
          showIcon
          message="奖励规则保存后仍需后端幂等和风控校验"
          description={(
            <Space direction="vertical" size={4}>
              <Typography.Text>
                管理端只提交规则开关、钻石数、触发条件和领取限制；实际发放必须由后端按用户、订单、任务或广告回调做幂等校验。
              </Typography.Text>
              <Typography.Text type="secondary">
                JSON 字段会原样提交给后端，请避免写入密钥、openid 明文列表、手机号等敏感数据；上线前需要后端验证字段语义是否已接入。
              </Typography.Text>
            </Space>
          )}
        />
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
          <Alert
            type="info"
            showIcon
            message={`${rewardRuleTypeLabels[selectedType]}字段说明`}
            description={(
              <Space direction="vertical" size={4}>
                <Typography.Text>{selectedRuleDescription.scenario}</Typography.Text>
                <Typography.Text type="secondary">
                  触发条件示例：<Typography.Text code>{selectedRuleDescription.triggerExample}</Typography.Text>
                </Typography.Text>
                <Typography.Text type="secondary">
                  领取限制示例：<Typography.Text code>{selectedRuleDescription.limitExample}</Typography.Text>
                </Typography.Text>
                <Typography.Text type="secondary">{selectedRuleDescription.safety}</Typography.Text>
              </Space>
            )}
          />
          <Form.Item name="is_enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="diamonds" label="奖励钻石" extra="发放到用户钻石账户的数量；0 表示不发放钻石但仍可保留规则占位。">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="trigger_conditions"
            label="触发条件 JSON"
            extra="描述后端触发奖励的业务事件和必要校验条件，例如注册成功、首笔支付成功、首次生图成功或广告回调通过。"
          >
            <TextArea rows={4} placeholder={selectedRuleDescription.triggerExample} />
          </Form.Item>
          <Form.Item
            name="claim_limits"
            label="领取限制 JSON"
            extra="描述后端领取频次、生命周期次数或每日上限；保存后需要后端按这些限制做幂等和防刷。"
          >
            <TextArea rows={4} placeholder={selectedRuleDescription.limitExample} />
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
