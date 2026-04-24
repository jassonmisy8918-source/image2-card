import { Table, Tag } from 'antd';

import { PageCard } from '@/components/PageCard';

export function RewardRecordsPage(): JSX.Element {
  return (
    <PageCard title="Reward Records" description="Registration, invite, ad, first generation, and first recharge rewards.">
      <Table
        rowKey="id"
        dataSource={[]}
        columns={[
          { title: 'ID', dataIndex: 'id' },
          { title: 'User', dataIndex: 'user_id' },
          { title: 'Type', dataIndex: 'type' },
          { title: 'Diamonds', dataIndex: 'diamonds' },
          { title: 'Status', dataIndex: 'status', render: (value) => <Tag>{value}</Tag> }
        ]}
      />
    </PageCard>
  );
}

