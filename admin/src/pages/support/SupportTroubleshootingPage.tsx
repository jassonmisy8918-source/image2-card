import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { Alert, Button, Card, Col, Form, Input, Row, Space, Typography } from 'antd';

import { PageCard } from '@/components/PageCard';

interface SupportQuery {
  user_id?: string;
  order_no?: string;
  task_id?: string;
  source_type?: string;
  source_id?: string;
  request_id?: string;
  operation_target_type?: string;
  operation_target_id?: string;
}

function clean(values: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values)
      .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : ''] as const)
      .filter(([, value]) => value !== '')
  );
}

function toPath(path: string, params: Record<string, unknown>): string {
  const search = new URLSearchParams(clean(params)).toString();

  return search ? `${path}?${search}` : path;
}

function actionLink(enabled: boolean, path: string, label: string): JSX.Element {
  if (!enabled) {
    return <Button disabled>{label}</Button>;
  }

  return (
    <Link to={path}>
      <Button>{label}</Button>
    </Link>
  );
}

export function SupportTroubleshootingPage(): JSX.Element {
  const [form] = Form.useForm<SupportQuery>();
  const [query, setQuery] = useState<SupportQuery>({});

  const links = useMemo(() => {
    const userId = query.user_id?.trim();
    const orderNo = query.order_no?.trim();
    const taskId = query.task_id?.trim();
    const sourceType = query.source_type?.trim();
    const sourceId = query.source_id?.trim();
    const requestId = query.request_id?.trim();
    const operationTargetType = query.operation_target_type?.trim();
    const operationTargetId = query.operation_target_id?.trim();

    return {
      user: {
        enabled: Boolean(userId),
        users: toPath('/operations/users', { keyword: userId }),
        orders: toPath('/operations/orders', { user_id: userId }),
        ledgers: toPath('/operations/diamond-ledgers', { user_id: userId }),
        rewards: toPath('/operations/reward-records', { user_id: userId }),
        tasks: toPath('/operations/generation-tasks', { user_id: userId })
      },
      order: {
        enabled: Boolean(orderNo),
        orders: toPath('/operations/orders', { keyword: orderNo }),
        operations: toPath('/operations/admin-operation-logs', {
          target_type: 'payment_order',
          keyword: orderNo
        })
      },
      task: {
        enabled: Boolean(taskId),
        tasks: toPath('/operations/generation-tasks', { keyword: taskId }),
        aiLogs: toPath('/operations/ai-call-logs', { keyword: taskId }),
        operations: toPath('/operations/admin-operation-logs', {
          target_type: 'generation_task',
          target_id: taskId
        })
      },
      source: {
        enabled: Boolean(sourceType || sourceId),
        ledgers: toPath('/operations/diamond-ledgers', {
          source_type: sourceType,
          source_id: sourceId
        }),
        rewards: toPath('/operations/reward-records', {
          source_type: sourceType,
          source_id: sourceId
        })
      },
      ai: {
        enabled: Boolean(requestId),
        logs: toPath('/operations/ai-call-logs', { keyword: requestId })
      },
      operation: {
        enabled: Boolean(operationTargetType || operationTargetId),
        logs: toPath('/operations/admin-operation-logs', {
          target_type: operationTargetType,
          target_id: operationTargetId
        })
      }
    };
  }, [query]);

  return (
    <PageCard title="客服排障" description="按用户、订单、任务、流水来源和操作目标快速跳转到运营列表。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          message="排障入口只生成筛选跳转，不读取敏感配置。"
          description="客服先填一个已知线索，再跳到用户、订单、生成任务、钻石流水、奖励记录、AI 日志或操作日志继续排查。"
        />

        <Form
          form={form}
          layout="vertical"
          onValuesChange={() => setQuery(form.getFieldsValue())}
        >
          <Row gutter={[16, 0]}>
            <Col xs={24} md={8}>
              <Form.Item name="user_id" label="用户 ID">
                <Input allowClear placeholder="例如：10006" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="order_no" label="订单号">
                <Input allowClear placeholder="支付订单号 / 微信交易号关键词" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="task_id" label="生成任务 ID">
                <Input allowClear placeholder="例如：2031" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="source_type" label="流水/奖励来源类型">
                <Input allowClear placeholder="generation_task / payment_order" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="source_id" label="流水/奖励来源 ID">
                <Input allowClear placeholder="来源对象 ID" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="request_id" label="AI 请求 ID">
                <Input allowClear placeholder="Provider request_id" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="operation_target_type" label="操作日志目标类型">
                <Input allowClear placeholder="user / payment_order / generation_task" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="operation_target_id" label="操作日志目标 ID">
                <Input allowClear placeholder="目标对象 ID" />
              </Form.Item>
            </Col>
          </Row>
        </Form>

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card title="按用户排查" size="small">
              <Space wrap>
                {actionLink(links.user.enabled, links.user.users, '用户详情')}
                {actionLink(links.user.enabled, links.user.orders, '用户订单')}
                {actionLink(links.user.enabled, links.user.ledgers, '用户流水')}
                {actionLink(links.user.enabled, links.user.rewards, '用户奖励')}
                {actionLink(links.user.enabled, links.user.tasks, '用户任务')}
              </Space>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="按订单排查" size="small">
              <Space wrap>
                {actionLink(links.order.enabled, links.order.orders, '查订单')}
                {actionLink(links.order.enabled, links.order.operations, '订单操作日志')}
              </Space>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="按生成任务排查" size="small">
              <Space wrap>
                {actionLink(links.task.enabled, links.task.tasks, '查生成任务')}
                {actionLink(links.task.enabled, links.task.aiLogs, '查 AI 日志')}
                {actionLink(links.task.enabled, links.task.operations, '任务操作日志')}
              </Space>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="按来源对象排查" size="small">
              <Space wrap>
                {actionLink(links.source.enabled, links.source.ledgers, '查钻石流水')}
                {actionLink(links.source.enabled, links.source.rewards, '查奖励记录')}
              </Space>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="按 AI 请求排查" size="small">
              <Space wrap>{actionLink(links.ai.enabled, links.ai.logs, '查 AI 调用日志')}</Space>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="按操作目标排查" size="small">
              <Space wrap>{actionLink(links.operation.enabled, links.operation.logs, '查操作日志')}</Space>
            </Card>
          </Col>
        </Row>

        <Typography.Paragraph type="secondary">
          建议排障顺序：先定位用户，再查看订单/任务，再核对钻石流水和奖励记录，最后用操作日志确认后台操作来源。
        </Typography.Paragraph>
      </Space>
    </PageCard>
  );
}
