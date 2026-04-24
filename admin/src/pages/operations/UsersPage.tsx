import { Table, Tag } from 'antd';

import { PageCard } from '@/components/PageCard';

export function UsersPage(): JSX.Element {
  return (
    <PageCard title="Users" description="Mini program users, balances, and invitation state.">
      <Table
        rowKey="id"
        dataSource={[]}
        columns={[
          { title: 'ID', dataIndex: 'id' },
          { title: 'Nickname', dataIndex: 'nickname' },
          { title: 'Diamonds', dataIndex: 'diamond_balance' },
          { title: 'Invite code', dataIndex: 'invite_code' },
          { title: 'Status', dataIndex: 'status', render: (value) => <Tag>{value}</Tag> }
        ]}
      />
    </PageCard>
  );
}

