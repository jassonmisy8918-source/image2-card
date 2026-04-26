import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Alert, Button, Card, Col, Row, Skeleton, Space, Statistic, Table, Tag, Typography, message } from 'antd';

import {
  fetchAiCallLogs,
  fetchDiamondLedgers,
  fetchGenerationTasks,
  fetchOrders,
  fetchRechargePackages,
  fetchRewardRecords,
  fetchUsers
} from '@/api/operations';
import {
  fetchAiProviderConfig,
  fetchCosConfig,
  fetchWechatAdConfig,
  fetchWechatMiniappConfig,
  fetchWechatPayConfig
} from '@/api/config';
import { fetchAdminSystemHealth } from '@/api/health';
import { getApiErrorMessage } from '@/api/http';
import { fetchRewardRules } from '@/api/reward';
import { PageCard } from '@/components/PageCard';
import type { AdminSystemHealth } from '@/types/health';
import type { RewardRule, RewardRuleType } from '@/types/reward';
import { rewardRuleTypes } from '@/types/reward';

interface DashboardMetric {
  key: string;
  title: string;
  value: number;
  suffix?: string;
}

interface ConfigCheck {
  key: string;
  name: string;
  status: 'enabled' | 'disabled' | 'missing' | 'unknown' | 'warning' | 'error';
  detail: string;
  configPath?: string;
}

interface DashboardState {
  metrics: DashboardMetric[];
  checks: ConfigCheck[];
}

const rewardRuleLabels: Record<RewardRuleType, string> = {
  ad: '广告奖励',
  first_generation: '首生图',
  first_recharge: '首充',
  invite: '邀请奖励',
  registration: '注册奖励'
};

const defaultState: DashboardState = {
  metrics: [
    { key: 'users', title: '用户数', value: 0 },
    { key: 'queued_tasks', title: '排队任务', value: 0 },
    { key: 'paid_orders', title: '已支付订单', value: 0 },
    { key: 'reward_records', title: '奖励记录', value: 0 }
  ],
  checks: [
    { key: 'system_health', name: '系统健康', status: 'unknown', detail: '未检查', configPath: '/validation/server' },
    { key: 'miniapp', name: '微信小程序', status: 'unknown', detail: '未检查', configPath: '/configs/wechat-miniapp' },
    { key: 'ai', name: 'AI 服务商', status: 'unknown', detail: '未检查', configPath: '/configs/ai-provider' },
    { key: 'cos', name: '腾讯 COS', status: 'unknown', detail: '未检查', configPath: '/configs/cos' },
    { key: 'pay', name: '微信支付', status: 'unknown', detail: '未检查', configPath: '/configs/wechat-pay' },
    { key: 'ad', name: '激励广告', status: 'unknown', detail: '未检查', configPath: '/configs/wechat-ad' },
    { key: 'reward_rules', name: '奖励规则', status: 'unknown', detail: '未检查', configPath: '/configs/reward-rules' },
    { key: 'packages', name: '充值套餐', status: 'unknown', detail: '未检查' },
    { key: 'ledgers', name: '钻石流水', status: 'unknown', detail: '未检查' },
    { key: 'ai_logs', name: 'AI 调用日志', status: 'unknown', detail: '未检查' }
  ]
};

function configStatus(isEnabled?: boolean, exists = true): ConfigCheck['status'] {
  if (!exists) {
    return 'missing';
  }

  return isEnabled ? 'enabled' : 'disabled';
}

function renderStatus(status: ConfigCheck['status']): JSX.Element {
  const statusMap: Record<ConfigCheck['status'], { color: string; label: string }> = {
    enabled: { color: 'success', label: '已启用' },
    disabled: { color: 'default', label: '未启用' },
    missing: { color: 'warning', label: '未配置' },
    warning: { color: 'warning', label: '需处理' },
    error: { color: 'error', label: '异常' },
    unknown: { color: 'default', label: '未检查' }
  };
  const item = statusMap[status];

  return <Tag color={item.color}>{item.label}</Tag>;
}

function healthStatus(health: AdminSystemHealth | null): ConfigCheck['status'] {
  if (!health) {
    return 'unknown';
  }

  if (health.status === 'ready') {
    return 'enabled';
  }

  if (health.status === 'error') {
    return 'error';
  }

  return 'warning';
}

function healthDetail(health: AdminSystemHealth | null): string {
  if (!health) {
    return '健康接口未返回，进入服务器验证页查看详情';
  }

  const database = health.database?.status ?? 'unknown';
  const queue = health.queue?.connection ?? health.queue?.status ?? 'unknown';
  const pending = health.queue?.pending_generation_tasks ?? '未知';

  return `数据库 ${database} / 队列 ${queue} / 待处理生成 ${pending}`;
}

function rewardRuleStatus(rules: RewardRule[]): ConfigCheck['status'] {
  if (rules.length === 0) {
    return 'missing';
  }

  const enabledRuleCount = rules.filter((rule) => rule.is_enabled).length;
  if (enabledRuleCount === rewardRuleTypes.length) {
    return 'enabled';
  }

  return enabledRuleCount > 0 ? 'warning' : 'disabled';
}

function rewardRuleDetail(rules: RewardRule[]): string {
  if (rules.length === 0) {
    return '未保存注册、邀请、首充、首生图、广告奖励规则';
  }

  const savedTypes = new Set(rules.map((rule) => rule.type));
  const missingTypes = rewardRuleTypes.filter((type) => !savedTypes.has(type));
  const enabledTypes = rules.filter((rule) => rule.is_enabled).map((rule) => rewardRuleLabels[rule.type] ?? rule.type);

  if (missingTypes.length > 0) {
    return `缺少 ${missingTypes.map((type) => rewardRuleLabels[type]).join('、')}；已启用 ${enabledTypes.length} 项`;
  }

  return `已配置 ${rules.length} 项，已启用 ${enabledTypes.length} 项：${enabledTypes.join('、') || '暂无'}`;
}

export function DashboardPage(): JSX.Element {
  const [state, setState] = useState<DashboardState>(defaultState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);

      try {
        const [
          users,
          queuedTasks,
          paidOrders,
          rewardRecords,
          ledgers,
          aiLogs,
          packages,
          aiConfig,
          cosConfig,
          wechatMiniappConfig,
          wechatPayConfig,
          wechatAdConfig,
          rewardRules,
          systemHealth
        ] = await Promise.all([
          fetchUsers({ page: 1 }),
          fetchGenerationTasks({ page: 1, status: 'queued' }),
          fetchOrders({ page: 1, status: 'paid' }),
          fetchRewardRecords({ page: 1 }),
          fetchDiamondLedgers({ page: 1 }),
          fetchAiCallLogs({ page: 1 }),
          fetchRechargePackages({ page: 1, status: 'enabled' }),
          fetchAiProviderConfig(),
          fetchCosConfig(),
          fetchWechatMiniappConfig(),
          fetchWechatPayConfig(),
          fetchWechatAdConfig(),
          fetchRewardRules(),
          fetchAdminSystemHealth().catch(() => null)
        ]);

        setState({
          metrics: [
            { key: 'users', title: '用户数', value: users.total },
            { key: 'queued_tasks', title: '排队任务', value: queuedTasks.total },
            { key: 'paid_orders', title: '已支付订单', value: paidOrders.total },
            { key: 'reward_records', title: '奖励记录', value: rewardRecords.total }
          ],
          checks: [
            {
              key: 'system_health',
              name: '系统健康',
              status: healthStatus(systemHealth),
              detail: healthDetail(systemHealth),
              configPath: '/validation/server'
            },
            {
              key: 'miniapp',
              name: '微信小程序',
              status: configStatus(wechatMiniappConfig?.is_enabled, Boolean(wechatMiniappConfig)),
              detail: wechatMiniappConfig?.app_id || '未保存 AppID',
              configPath: '/configs/wechat-miniapp'
            },
            {
              key: 'ai',
              name: 'AI 服务商',
              status: configStatus(aiConfig?.is_enabled, Boolean(aiConfig)),
              detail: aiConfig ? `${aiConfig.model} / ${aiConfig.has_api_key ? 'Key 已保存' : 'Key 未保存'}` : '未保存服务商配置',
              configPath: '/configs/ai-provider'
            },
            {
              key: 'cos',
              name: '腾讯 COS',
              status: configStatus(cosConfig?.is_enabled, Boolean(cosConfig)),
              detail: cosConfig ? `${cosConfig.bucket} / ${cosConfig.region}` : '未保存 COS',
              configPath: '/configs/cos'
            },
            {
              key: 'pay',
              name: '微信支付',
              status: configStatus(wechatPayConfig?.is_enabled, Boolean(wechatPayConfig)),
              detail: wechatPayConfig ? `${wechatPayConfig.mch_id} / ${wechatPayConfig.has_api_v3_key ? 'Key 已保存' : 'Key 未保存'}` : '未保存商户配置',
              configPath: '/configs/wechat-pay'
            },
            {
              key: 'ad',
              name: '激励广告',
              status: configStatus(wechatAdConfig?.is_enabled, Boolean(wechatAdConfig)),
              detail: wechatAdConfig ? `${wechatAdConfig.reward_diamonds} 钻石 / 每日 ${wechatAdConfig.daily_limit} 次` : '未保存广告配置',
              configPath: '/configs/wechat-ad'
            },
            {
              key: 'reward_rules',
              name: '奖励规则',
              status: rewardRuleStatus(rewardRules),
              detail: rewardRuleDetail(rewardRules),
              configPath: '/configs/reward-rules'
            },
            {
              key: 'packages',
              name: '充值套餐',
              status: packages.total > 0 ? 'enabled' : 'missing',
              detail: `${packages.total} 个已启用套餐`
            },
            {
              key: 'ledgers',
              name: '钻石流水',
              status: ledgers.total > 0 ? 'enabled' : 'unknown',
              detail: `${ledgers.total} 条流水`
            },
            {
              key: 'ai_logs',
              name: 'AI 调用日志',
              status: aiLogs.total > 0 ? 'enabled' : 'unknown',
              detail: `${aiLogs.total} 条日志`
            }
          ]
        });
      } catch (loadError) {
        const messageText = getApiErrorMessage(loadError, '加载运营总览失败');
        setError(messageText);
        message.error(messageText);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <PageCard title="运营总览" description="汇总生成、支付、奖励、配置和存储链路的管理端状态。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {error ? <Alert type="error" showIcon message={error} /> : null}
        <Alert
          type="info"
          showIcon
          message="准备服务器验证时，请从集中检查入口开始。"
          description="先确认路由、类型检查、构建和管理端接口合同，再进入微信支付、COS、AI 和广告真实联调。"
          action={
            <Space>
              <Link to="/support/troubleshooting">
                <Button size="small">客服排障</Button>
              </Link>
              <Link to="/validation/server">
                <Button size="small" type="primary">
                  打开验证入口
                </Button>
              </Link>
            </Space>
          }
        />
        <Row gutter={[16, 16]}>
          {state.metrics.map((metric) => (
            <Col xs={24} sm={12} lg={6} key={metric.key}>
              <Card size="small">
                <Skeleton loading={loading} active paragraph={false}>
                  <Statistic title={metric.title} value={metric.value} suffix={metric.suffix} />
                </Skeleton>
              </Card>
            </Col>
          ))}
        </Row>
        <Table
          loading={loading}
          rowKey="key"
          dataSource={state.checks}
          columns={[
            { title: '检查项', dataIndex: 'name' },
            { title: '状态', dataIndex: 'status', render: renderStatus },
            {
              title: '摘要',
              dataIndex: 'detail',
              render: (value: string) => <Typography.Text type="secondary">{value}</Typography.Text>
            },
            {
              title: '下一步',
              dataIndex: 'configPath',
              width: 128,
              render: (value: string | undefined, record: ConfigCheck) =>
                value ? (
                  <Link to={value}>
                    <Button size="small">{record.key === 'system_health' ? '去验证' : '去配置'}</Button>
                  </Link>
                ) : (
                  <Typography.Text type="secondary">按清单验证</Typography.Text>
                )
            }
          ]}
          pagination={false}
        />
      </Space>
    </PageCard>
  );
}

