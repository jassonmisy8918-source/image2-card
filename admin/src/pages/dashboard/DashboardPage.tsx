import { Card, Col, Row, Statistic, Table, Tag } from 'antd';

import { PageCard } from '@/components/PageCard';

const metrics = [
  { title: 'Users', value: 0 },
  { title: 'Queued tasks', value: 0 },
  { title: 'Paid orders', value: 0 },
  { title: 'Diamonds issued', value: 0 }
];

export function DashboardPage(): JSX.Element {
  return (
    <PageCard title="Dashboard" description="Operational snapshot for generation, payment, and reward flows.">
      <Row gutter={[16, 16]}>
        {metrics.map((metric) => (
          <Col xs={24} sm={12} lg={6} key={metric.title}>
            <Card size="small">
              <Statistic title={metric.title} value={metric.value} />
            </Card>
          </Col>
        ))}
      </Row>
      <Table
        style={{ marginTop: 16 }}
        rowKey="key"
        dataSource={[
          { key: 'ai', name: 'AI provider', status: 'Not configured' },
          { key: 'cos', name: 'Tencent COS', status: 'Not configured' },
          { key: 'pay', name: 'WeChat Pay', status: 'Not configured' },
          { key: 'ad', name: 'Rewarded video ad', status: 'Not configured' }
        ]}
        columns={[
          { title: 'Check', dataIndex: 'name' },
          { title: 'Status', dataIndex: 'status', render: (value) => <Tag>{value}</Tag> }
        ]}
        pagination={false}
      />
    </PageCard>
  );
}

