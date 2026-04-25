import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Alert, Button, Card, Flex, Form, Input, Spin, Typography, message } from 'antd';

import { hasAccessToken, login, resolveCurrentSession } from '@/api/auth';
import { getApiErrorMessage } from '@/api/http';
import type { LoginPayload } from '@/types/auth';

export function LoginPage(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const [checkingSession, setCheckingSession] = useState(() => hasAccessToken());
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!hasAccessToken()) {
      setCheckingSession(false);
      return () => {
        active = false;
      };
    }

    setCheckingSession(true);

    void resolveCurrentSession()
      .then((session) => {
        if (!active) {
          return;
        }

        if (session) {
          navigate((location.state as { from?: string } | null)?.from ?? '/dashboard', { replace: true });
          return;
        }

        setCheckingSession(false);
      })
      .catch(() => {
        if (active) {
          setCheckingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, [location.state, navigate]);

  if (checkingSession) {
    return (
      <main className="login-page">
        <Card className="login-card" bordered={false}>
          <Flex vertical align="center" justify="center" style={{ minHeight: 220, gap: 12 }}>
            <Spin size="large" />
            <Typography.Text type="secondary">正在检查已有管理员会话...</Typography.Text>
          </Flex>
        </Card>
      </main>
    );
  }

  const submit = async (values: LoginPayload): Promise<void> => {
    setLoading(true);
    setSubmitError(null);

    try {
      const session = await login(values);

      if (!session.accessToken && !session.token) {
        throw new Error('登录成功，但接口未返回管理员访问令牌。');
      }

      message.success('登录成功。');
      navigate((location.state as { from?: string } | null)?.from ?? '/dashboard', { replace: true });
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '无法登录，请检查邮箱和密码后重试。');
      setSubmitError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <Card className="login-card" bordered={false}>
        <Typography.Title level={3}>Images2 Pro 管理后台</Typography.Title>
        <Typography.Paragraph type="secondary">
          使用 Laravel API 签发的管理员令牌登录，服务商密钥和支付密钥只保存在服务端。
        </Typography.Paragraph>
        {submitError ? (
          <Alert
            style={{ marginBottom: 16 }}
            type="error"
            showIcon
            message="登录失败"
            description={submitError}
          />
        ) : null}
        <Form layout="vertical" onFinish={submit} onValuesChange={() => submitError && setSubmitError(null)}>
          <Form.Item name="email" label="邮箱" rules={[{ required: true, message: '请输入邮箱' }, { type: 'email', message: '请输入有效邮箱' }]}>
            <Input autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            登录
          </Button>
        </Form>
      </Card>
    </main>
  );
}
