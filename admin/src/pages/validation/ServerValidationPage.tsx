import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Alert, Button, Card, Col, Collapse, Descriptions, Row, Space, Steps, Table, Tag, Typography, message } from 'antd';

import { fetchAdminSystemHealth } from '@/api/health';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { AdminHealthConfigStatus, AdminSystemHealth } from '@/types/health';

interface ValidationCommand {
  key: string;
  area: string;
  command: string;
  note: string;
}

interface ValidationEndpoint {
  key: string;
  method: 'GET' | 'POST';
  path: string;
  purpose: string;
}

interface ValidationGate {
  key: string;
  title: string;
  status: 'ready' | 'server' | 'external';
  detail: string;
}

interface ConfigValidationLink {
  key: string;
  label: string;
  path: string;
  healthKey: string;
  serverValidation: string;
  auditFocus: string;
}

interface HealthConfigRow {
  key: string;
  label: string;
  status: string;
  configured: boolean;
  enabled: boolean;
  detail: string;
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/admin';

const validationCommands: ValidationCommand[] = [
  {
    key: 'backend-route-list',
    area: '后端路由',
    command: 'php artisan route:list --path=admin',
    note: '确认管理端列表、详情、导出和支付操作路由已注册。'
  },
  {
    key: 'backend-tests',
    area: '后端测试',
    command: 'php artisan test',
    note: '覆盖鉴权、配置、支付、奖励、流水和回调核心路径。'
  },
  {
    key: 'admin-typecheck',
    area: '管理端',
    command: 'npm run typecheck',
    note: '检查 React 管理端类型、路由和 API 调用签名。'
  },
  {
    key: 'admin-build',
    area: '管理端',
    command: 'npm run build',
    note: '确认生产构建可生成并记录 Vite chunk 警告。'
  },
  {
    key: 'miniapp-typecheck',
    area: '小程序',
    command: 'npm run typecheck',
    note: '检查 uni-app 页面、store 和 API 类型。'
  },
  {
    key: 'miniapp-build',
    area: '小程序',
    command: 'npm run build:mp-weixin',
    note: '生成微信小程序包后再导入微信开发者工具。'
  }
];

const smokeEndpoints: ValidationEndpoint[] = [
  { key: 'auth-login', method: 'POST', path: '/admin/login', purpose: '登录并取得管理端 token。' },
  { key: 'auth-me', method: 'GET', path: '/admin/me', purpose: '确认受保护接口和当前账号信息。' },
  { key: 'system-health', method: 'GET', path: '/admin/system/health', purpose: '确认数据库、队列、存储和第三方配置 readiness。' },
  { key: 'orders', method: 'GET', path: '/admin/orders', purpose: '验证订单列表分页、筛选和状态文案。' },
  { key: 'order-detail', method: 'GET', path: '/admin/orders/{paymentOrder}', purpose: '验证支付、退款、回调和失败 payload 别名。' },
  { key: 'order-sync', method: 'POST', path: '/admin/orders/{paymentOrder}/sync', purpose: '同步微信支付查单结果。' },
  { key: 'order-close', method: 'POST', path: '/admin/orders/{paymentOrder}/close', purpose: '关闭未支付订单。' },
  { key: 'order-refund', method: 'POST', path: '/admin/orders/{paymentOrder}/refund', purpose: '发起退款并记录操作日志。' },
  { key: 'refund-query', method: 'POST', path: '/admin/orders/{paymentOrder}/refund/query', purpose: '查询退款状态并同步钻石冲正。' },
  { key: 'task-detail', method: 'GET', path: '/admin/generation-tasks/{generationTask}', purpose: '验证生成任务详情和失败原因。' },
  { key: 'orders-export', method: 'GET', path: '/admin/orders/export', purpose: '验证订单当前筛选导出 CSV、文件名和 UTF-8 可读性。' },
  { key: 'users-export', method: 'GET', path: '/admin/users/export', purpose: '验证用户当前筛选导出 CSV、文件名和 UTF-8 可读性。' },
  { key: 'tasks-export', method: 'GET', path: '/admin/generation-tasks/export', purpose: '验证生成任务当前筛选导出 CSV。' },
  { key: 'payment-notify', method: 'POST', path: '/api/wechat-pay/notify', purpose: '微信支付回调入口，只能在沙箱或真实低风险订单中验证。' },
  { key: 'refund-notify', method: 'POST', path: '/api/wechat-pay/refund-notify', purpose: '微信退款回调入口，只能在沙箱或真实低风险退款中验证。' }
];

const releaseGates: ValidationGate[] = [
  {
    key: 'env',
    title: '环境和密钥',
    status: 'server',
    detail: '服务器 `.env` 必须配置数据库、Redis、队列、COS、微信小程序、微信支付、AI Provider 和 admin JWT。'
  },
  {
    key: 'admin-contract',
    title: '管理端合同',
    status: 'ready',
    detail: '本页面聚合待验证路由、命令和导出/详情烟测点，方便服务器验证时逐项勾验。'
  },
  {
    key: 'miniapp-devtools',
    title: '微信开发者工具',
    status: 'server',
    detail: '小程序包需要在微信开发者工具中验证页面导航、图片选择、支付和广告组件行为。'
  },
  {
    key: 'third-party',
    title: '第三方真实链路',
    status: 'external',
    detail: '微信支付、退款回调、COS 上传、AI 生成和广告奖励仍需沙箱或低风险测试账号。'
  }
];

const configValidationLinks: ConfigValidationLink[] = [
  {
    key: 'cos',
    label: '腾讯 COS',
    path: '/configs/cos',
    healthKey: 'cos',
    serverValidation: 'Bucket、Region、SecretKey、上传目录和存储写入权限',
    auditFocus: '保存配置时只记录密钥状态，不记录 SecretKey 明文'
  },
  {
    key: 'ai-provider',
    label: 'AI 服务商',
    path: '/configs/ai-provider',
    healthKey: 'ai_provider',
    serverValidation: 'Base URL、模型、API Key、超时重试和生成任务调用',
    auditFocus: '保存配置时只记录 API Key 是否存在，不记录 Key 明文'
  },
  {
    key: 'wechat-miniapp',
    label: '微信小程序',
    path: '/configs/wechat-miniapp',
    healthKey: 'wechat_miniapp',
    serverValidation: 'AppID、AppSecret、jscode2session 和生产环境模拟登录禁用',
    auditFocus: '记录登录开关和模拟登录开关变更，AppSecret 不落明文'
  },
  {
    key: 'miniapp-runtime',
    label: '小程序文案',
    path: '/configs/miniapp',
    healthKey: 'miniapp_runtime',
    serverValidation: '公开运行时文案、入口开关和安全边界说明下发',
    auditFocus: '记录公开配置变更，确认没有下发支付、COS、AI 密钥'
  },
  {
    key: 'wechat-ad',
    label: '微信广告',
    path: '/configs/wechat-ad',
    healthKey: 'wechat_ad',
    serverValidation: '广告位 ID、奖励钻石、每日上限和真实激励视频回调',
    auditFocus: '记录奖励数量和上限变更，便于排查异常发放'
  },
  {
    key: 'wechat-pay',
    label: '微信支付',
    path: '/configs/wechat-pay',
    healthKey: 'wechat_pay',
    serverValidation: '商户号、API v3 Key、私钥、平台证书、支付和退款回调',
    auditFocus: '记录证书下载、回调地址和启用开关，密钥/私钥只显示状态'
  }
];

function copyCommand(command: string): void {
  if (!navigator.clipboard) {
    message.warning('当前浏览器不支持剪贴板，请手动复制命令。');
    return;
  }

  void navigator.clipboard
    .writeText(command)
    .then(() => message.success('命令已复制。'))
    .catch(() => message.warning('复制失败，请手动复制命令。'));
}

function renderGateStatus(status: ValidationGate['status']): JSX.Element {
  const statusMap: Record<ValidationGate['status'], { color: string; label: string }> = {
    ready: { color: 'success', label: '前端已就绪' },
    server: { color: 'warning', label: '需服务器验证' },
    external: { color: 'error', label: '需第三方联调' }
  };
  const item = statusMap[status];

  return <Tag color={item.color}>{item.label}</Tag>;
}

function renderHealthStatus(status?: string): JSX.Element {
  const statusMap: Record<string, { color: string; label: string }> = {
    ready: { color: 'success', label: '就绪' },
    degraded: { color: 'warning', label: '需处理' },
    error: { color: 'error', label: '异常' },
    ok: { color: 'success', label: '正常' },
    configured: { color: 'processing', label: '已配置' },
    needs_async_worker: { color: 'warning', label: '需队列 Worker' },
    missing_config: { color: 'default', label: '缺配置' }
  };
  const item = statusMap[status ?? ''] ?? { color: 'default', label: status ?? '未知' };

  return <Tag color={item.color}>{item.label}</Tag>;
}

function booleanText(value?: boolean): string {
  if (value === true) {
    return '是';
  }

  if (value === false) {
    return '否';
  }

  return '未知';
}

function formatConfigDetail(config: AdminHealthConfigStatus): string {
  const ignoredKeys = new Set(['status', 'configured', 'enabled']);
  const visibleValues = Object.entries(config)
    .filter(([key, value]) => !ignoredKeys.has(key) && value !== undefined && value !== null && value !== false && value !== '')
    .slice(0, 5)
    .map(([key, value]) => `${key}: ${String(value)}`);

  return visibleValues.length > 0 ? visibleValues.join(' / ') : '等待服务器配置';
}

function configRows(configs?: Record<string, AdminHealthConfigStatus>): HealthConfigRow[] {
  const labels: Record<string, string> = {
    ai_provider: 'AI 服务商',
    cos: '腾讯 COS',
    wechat_miniapp: '微信小程序',
    wechat_pay: '微信支付',
    wechat_ad: '微信广告'
  };

  return Object.entries(configs ?? {}).map(([key, value]) => ({
    key,
    label: labels[key] ?? key,
    status: value.status ?? 'unknown',
    configured: value.configured === true,
    enabled: value.enabled === true,
    detail: formatConfigDetail(value)
  }));
}

export function ServerValidationPage(): JSX.Element {
  const [health, setHealth] = useState<AdminSystemHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);

  async function loadHealth(): Promise<void> {
    setHealthLoading(true);
    setHealthError(null);

    try {
      setHealth(await fetchAdminSystemHealth());
    } catch (error) {
      const messageText = getApiErrorMessage(error, '加载服务器健康检查失败');
      setHealthError(messageText);
    } finally {
      setHealthLoading(false);
    }
  }

  useEffect(() => {
    void loadHealth();
  }, []);

  return (
    <PageCard title="服务器验证" description="把上线前需要在服务器上执行的运行检查、接口烟测和联调门禁集中到一个入口。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Alert
          type="warning"
          showIcon
          message="当前页面只提供服务器验证入口和操作清单"
          description="本地开发阶段不启动 Docker、不连接真实微信/COS/AI/广告数据。请在服务器或沙箱环境按顺序执行，并把结果回填到交接文档。"
        />

        <Descriptions bordered size="small" column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label="管理端 API 基址">{apiBaseUrl}</Descriptions.Item>
          <Descriptions.Item label="验证策略">先接口合同，后浏览器，再第三方联调</Descriptions.Item>
          <Descriptions.Item label="数据要求">准备 pending/paid/refunded 订单、失败/成功任务、启用/禁用用户</Descriptions.Item>
          <Descriptions.Item label="保密边界">密钥只保存在服务端，管理端只提交配置，不写入本地存储</Descriptions.Item>
        </Descriptions>

        <Card title="后台配置验证闭环">
          <Alert
            type="info"
            showIcon
            message="COS、AI、微信、小程序、广告和支付都从后台配置页维护，是否真正可用以服务器健康检查和沙箱/低风险联调为准。"
            description="保存配置后请回到本页刷新 /admin/system/health，并核对操作日志只记录配置动作和密钥状态，不保存密钥明文。"
            style={{ marginBottom: 16 }}
          />
          <Table<ConfigValidationLink>
            rowKey="key"
            dataSource={configValidationLinks}
            pagination={false}
            size="small"
            columns={[
              {
                title: '配置页',
                dataIndex: 'label',
                width: 140,
                render: (value: string, record) => <Link to={record.path}>{value}</Link>
              },
              {
                title: '健康检查键',
                dataIndex: 'healthKey',
                width: 160,
                render: (value: string) => <Typography.Text code>{value}</Typography.Text>
              },
              { title: '服务器验证重点', dataIndex: 'serverValidation' },
              {
                title: '审计提醒',
                dataIndex: 'auditFocus',
                render: (value: string) => <Typography.Text type="secondary">{value}</Typography.Text>
              }
            ]}
          />
        </Card>

        <Card
          title="后端系统健康"
          extra={
            <Space>
              {health ? renderHealthStatus(health.status) : null}
              <Button size="small" loading={healthLoading} onClick={() => void loadHealth()}>
                刷新健康检查
              </Button>
            </Space>
          }
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            {healthError ? <Alert type="error" showIcon message={healthError} /> : null}
            {health ? (
              <>
                <Descriptions bordered size="small" column={{ xs: 1, md: 3 }}>
                  <Descriptions.Item label="检查时间">{health.checked_at ?? '未知'}</Descriptions.Item>
                  <Descriptions.Item label="运行环境">{health.environment ?? '未知'}</Descriptions.Item>
                  <Descriptions.Item label="调试模式">{booleanText(health.app?.debug)}</Descriptions.Item>
                  <Descriptions.Item label="数据库">{renderHealthStatus(health.database?.status)}</Descriptions.Item>
                  <Descriptions.Item label="数据库连接">{health.database?.connection ?? '未知'}</Descriptions.Item>
                  <Descriptions.Item label="数据库错误">{health.database?.error ?? '无'}</Descriptions.Item>
                  <Descriptions.Item label="队列">{renderHealthStatus(health.queue?.status)}</Descriptions.Item>
                  <Descriptions.Item label="队列连接">{health.queue?.connection ?? '未知'}</Descriptions.Item>
                  <Descriptions.Item label="待处理生成任务">
                    {health.queue?.pending_generation_tasks ?? '未知'}
                  </Descriptions.Item>
                  <Descriptions.Item label="storage 可写">
                    {booleanText(health.storage?.storage_path_writable)}
                  </Descriptions.Item>
                  <Descriptions.Item label="logs 可写">{booleanText(health.storage?.logs_path_writable)}</Descriptions.Item>
                  <Descriptions.Item label="APP URL 已配置">{booleanText(health.app?.url_configured)}</Descriptions.Item>
                </Descriptions>
                <Table<HealthConfigRow>
                  rowKey="key"
                  dataSource={configRows(health.configs)}
                  pagination={false}
                  size="small"
                  columns={[
                    { title: '配置项', dataIndex: 'label' },
                    { title: '状态', dataIndex: 'status', render: (value: string) => renderHealthStatus(value) },
                    { title: '已保存', dataIndex: 'configured', render: (value: boolean) => booleanText(value) },
                    { title: '启用', dataIndex: 'enabled', render: (value: boolean) => booleanText(value) },
                    {
                      title: '非敏感摘要',
                      dataIndex: 'detail',
                      render: (value: string) => <Typography.Text type="secondary">{value}</Typography.Text>
                    }
                  ]}
                />
              </>
            ) : (
              <Alert type="info" showIcon message="登录后会自动读取 /admin/system/health；本地未启动后端时可忽略。" />
            )}
          </Space>
        </Card>

        <Steps
          current={0}
          items={[
            { title: '环境', description: 'env、数据库、Redis、队列' },
            { title: '后端', description: '路由、迁移、测试、种子数据' },
            { title: '管理端', description: '类型、构建、浏览器烟测' },
            { title: '小程序', description: '构建、DevTools、Figma UI' },
            { title: '第三方', description: '支付、退款、COS、AI、广告' }
          ]}
        />

        <Row gutter={[16, 16]}>
          {releaseGates.map((gate) => (
            <Col xs={24} md={12} xl={6} key={gate.key}>
              <Card size="small" title={gate.title} extra={renderGateStatus(gate.status)} style={{ height: '100%' }}>
                <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
                  {gate.detail}
                </Typography.Paragraph>
              </Card>
            </Col>
          ))}
        </Row>

        <Table
          rowKey="key"
          dataSource={validationCommands}
          pagination={false}
          columns={[
            { title: '区域', dataIndex: 'area', width: 120 },
            {
              title: '命令',
              dataIndex: 'command',
              render: (value: string) => <Typography.Text code>{value}</Typography.Text>
            },
            { title: '用途', dataIndex: 'note' },
            {
              title: '操作',
              dataIndex: 'command',
              width: 96,
              render: (value: string) => (
                <Button size="small" onClick={() => copyCommand(value)}>
                  复制
                </Button>
              )
            }
          ]}
        />

        <Collapse
          items={[
            {
              key: 'smoke',
              label: '管理端接口烟测清单',
              children: (
                <Table
                  rowKey="key"
                  dataSource={smokeEndpoints}
                  pagination={false}
                  size="small"
                  columns={[
                    {
                      title: '方法',
                      dataIndex: 'method',
                      width: 88,
                      render: (value: ValidationEndpoint['method']) => <Tag color={value === 'GET' ? 'blue' : 'purple'}>{value}</Tag>
                    },
                    {
                      title: '路径',
                      dataIndex: 'path',
                      render: (value: string) => <Typography.Text code>{value}</Typography.Text>
                    },
                    { title: '验证点', dataIndex: 'purpose' }
                  ]}
                />
              )
            },
            {
              key: 'browser',
              label: '浏览器验收重点',
              children: (
                <Space direction="vertical" size="small">
                  <Typography.Text>1. 先登录，再打开订单、生成任务、用户、AI 日志、充值套餐详情抽屉。</Typography.Text>
                  <Typography.Text>2. 用相同筛选条件验证列表和 CSV 导出，检查文件名、表头、编码和 5000 行上限。</Typography.Text>
                  <Typography.Text>3. 对 pending/paid/refunded 订单分别验证查单、关单、退款、退款查询按钮的可用状态和错误提示。</Typography.Text>
                  <Typography.Text>4. 检查敏感字段只显示掩码或状态，不在详情抽屉和复制 JSON 中泄露明文密钥。</Typography.Text>
                </Space>
              )
            },
            {
              key: 'handoff',
              label: '验证结果回填',
              children: (
                <Typography.Paragraph style={{ marginBottom: 0 }}>
                  完成服务器验证后，把实际命令、接口响应、浏览器结果、未通过项和第三方联调状态写入
                  <Typography.Text code>docs/HANDOFF.md</Typography.Text>，再进入发布门禁评审。
                </Typography.Paragraph>
              )
            }
          ]}
        />
      </Space>
    </PageCard>
  );
}
