import { Table, Tag } from 'antd';

import { PageCard } from '@/components/PageCard';

export function AiCallLogsPage(): JSX.Element {
  return (
    <PageCard title="AI Call Logs" description="Provider request, response, latency, and error diagnostics.">
      <Table
        rowKey="id"
        dataSource={[]}
        columns={[
          { title: 'ID', dataIndex: 'id' },
          { title: 'Task', dataIndex: 'generation_task_id' },
          { title: 'Provider', dataIndex: 'ai_provider_config_id' },
          { title: 'Latency', dataIndex: 'latency_ms' },
          { title: 'Status', dataIndex: 'status', render: (value) => <Tag>{value}</Tag> },
          { title: 'Error', dataIndex: 'error_message' }
        ]}
      />
    </PageCard>
  );
}

