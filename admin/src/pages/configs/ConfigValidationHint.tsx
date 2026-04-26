import { Link } from 'react-router-dom';

import { Alert, Button, Space, Typography } from 'antd';

interface ConfigValidationHintProps {
  configName: string;
  serverCheckKey: string;
  auditAction: string;
}

export function ConfigValidationHint({
  configName,
  serverCheckKey,
  auditAction
}: ConfigValidationHintProps): JSX.Element {
  return (
    <Alert
      type="warning"
      showIcon
      message={`${configName} 保存后仍需服务器验证`}
      description={(
        <Space direction="vertical" size={4}>
          <Typography.Text>
            管理端只负责提交后台配置和展示非敏感状态；上线前请在服务器验证页确认
            <Typography.Text code>{serverCheckKey}</Typography.Text>
            健康检查、真实凭证、回调地址和第三方链路。
          </Typography.Text>
          <Typography.Text type="secondary">
            审计提醒：保存、启用、证书下载等动作应写入操作日志，且不得记录密钥明文；重点核对
            {auditAction}。
          </Typography.Text>
        </Space>
      )}
      action={(
        <Link to="/validation/server">
          <Button size="small">去验证</Button>
        </Link>
      )}
    />
  );
}
