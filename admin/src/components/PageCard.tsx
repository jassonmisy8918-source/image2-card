import type { PropsWithChildren } from 'react';

import { Card, Space, Typography } from 'antd';

interface PageCardProps extends PropsWithChildren {
  title: string;
  description: string;
}

export function PageCard({ title, description, children }: PageCardProps): JSX.Element {
  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <div>
        <Typography.Title level={3} style={{ marginTop: 0, marginBottom: 4 }}>
          {title}
        </Typography.Title>
        <Typography.Text type="secondary">{description}</Typography.Text>
      </div>
      <Card bordered={false}>{children}</Card>
    </Space>
  );
}

