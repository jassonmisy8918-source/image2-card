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
            <Typography.Text type="secondary">Checking existing admin session...</Typography.Text>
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
        throw new Error('Login succeeded but no admin token was returned.');
      }

      message.success('Signed in successfully.');
      navigate((location.state as { from?: string } | null)?.from ?? '/dashboard', { replace: true });
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Unable to sign in. Check your email and password and try again.');
      setSubmitError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <Card className="login-card" bordered={false}>
        <Typography.Title level={3}>Images2 Pro Admin</Typography.Title>
        <Typography.Paragraph type="secondary">
          Use an admin token issued by the Laravel API. Provider keys and payment secrets stay server-side.
        </Typography.Paragraph>
        {submitError ? (
          <Alert
            style={{ marginBottom: 16 }}
            type="error"
            showIcon
            message="Sign-in failed"
            description={submitError}
          />
        ) : null}
        <Form layout="vertical" onFinish={submit} onValuesChange={() => submitError && setSubmitError(null)}>
          <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
            <Input autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            Sign in
          </Button>
        </Form>
      </Card>
    </main>
  );
}
