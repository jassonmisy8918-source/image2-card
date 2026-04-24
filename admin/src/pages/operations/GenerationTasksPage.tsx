import { Table, Tag } from 'antd';

import { PageCard } from '@/components/PageCard';

export function GenerationTasksPage(): JSX.Element {
  return (
    <PageCard title="Generation Tasks" description="Queued AI tasks and refund-sensitive failure states.">
      <Table
        rowKey="id"
        dataSource={[]}
        columns={[
          { title: 'ID', dataIndex: 'id' },
          { title: 'User', dataIndex: 'user_id' },
          { title: 'Image type', dataIndex: 'image_type_id' },
          { title: 'Cost', dataIndex: 'diamonds_cost' },
          { title: 'Status', dataIndex: 'status', render: (value) => <Tag>{value}</Tag> },
          { title: 'Failure', dataIndex: 'failure_reason' }
        ]}
      />
    </PageCard>
  );
}

