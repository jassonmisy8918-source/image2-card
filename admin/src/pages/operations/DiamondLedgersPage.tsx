import { Table } from 'antd';

import { PageCard } from '@/components/PageCard';

export function DiamondLedgersPage(): JSX.Element {
  return (
    <PageCard title="Diamond Ledgers" description="Immutable audit trail for diamond balance changes.">
      <Table
        rowKey="id"
        dataSource={[]}
        columns={[
          { title: 'ID', dataIndex: 'id' },
          { title: 'User', dataIndex: 'user_id' },
          { title: 'Type', dataIndex: 'type' },
          { title: 'Amount', dataIndex: 'amount' },
          { title: 'Balance after', dataIndex: 'balance_after' },
          { title: 'Source', dataIndex: 'source_type' }
        ]}
      />
    </PageCard>
  );
}

