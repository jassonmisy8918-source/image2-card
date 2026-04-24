import { Table, Tag } from 'antd';

import { PageCard } from '@/components/PageCard';

export function OrdersPage(): JSX.Element {
  return (
    <PageCard title="Orders" description="Recharge orders and payment status.">
      <Table
        rowKey="id"
        dataSource={[]}
        columns={[
          { title: 'Order no', dataIndex: 'order_no' },
          { title: 'User', dataIndex: 'user_id' },
          { title: 'Amount', dataIndex: 'amount_cents' },
          { title: 'Diamonds', dataIndex: 'diamonds' },
          { title: 'Status', dataIndex: 'status', render: (value) => <Tag>{value}</Tag> }
        ]}
      />
    </PageCard>
  );
}

