import { Card, Typography } from 'antd';

export function RoutePlaceholder(): JSX.Element {
  return (
    <Card bordered={false}>
      <Typography.Text type="secondary">Route placeholder</Typography.Text>
    </Card>
  );
}
