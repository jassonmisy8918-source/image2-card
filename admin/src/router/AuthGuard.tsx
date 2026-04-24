import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { getApiErrorMessage } from '@/api/http';
import { getCachedAuthSession, hasAccessToken, resolveCurrentSession } from '@/api/auth';
import type { AppRouteDefinition } from '@/types/router';
import { Flex, Spin, Typography, message } from 'antd';

interface AuthGuardProps extends PropsWithChildren {
  route: AppRouteDefinition;
}

export function AuthGuard({ children, route }: AuthGuardProps): JSX.Element {
  const location = useLocation();
  const [messageApi, contextHolder] = message.useMessage();
  const [status, setStatus] = useState<'checking' | 'ready' | 'blocked'>(() => {
    if (!route.requiresAuth) {
      return 'ready';
    }

    if (!hasAccessToken()) {
      return 'blocked';
    }

    return getCachedAuthSession() ? 'ready' : 'checking';
  });

  useEffect(() => {
    let active = true;

    if (!route.requiresAuth) {
      setStatus('ready');
      return () => {
        active = false;
      };
    }

    if (!hasAccessToken()) {
      setStatus('blocked');
      return () => {
        active = false;
      };
    }

    if (getCachedAuthSession()) {
      setStatus('ready');
      return () => {
        active = false;
      };
    }

    setStatus('checking');

    void resolveCurrentSession()
      .then((session) => {
        if (!active) {
          return;
        }

        setStatus(session ? 'ready' : 'blocked');
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        messageApi.error(getApiErrorMessage(error, 'Unable to verify the current login session.'));
        setStatus('blocked');
      });

    return () => {
      active = false;
    };
  }, [messageApi, route.requiresAuth]);

  if (!route.requiresAuth) {
    return <>{children}</>;
  }

  if (status === 'checking') {
    return (
      <>
        {contextHolder}
        <Flex vertical align="center" justify="center" style={{ minHeight: '50vh', gap: 12 }}>
          <Spin size="large" />
          <Typography.Text type="secondary">Verifying admin session...</Typography.Text>
        </Flex>
      </>
    );
  }

  if (status === 'ready') {
    return (
      <>
        {contextHolder}
        {children}
      </>
    );
  }

  return (
    <>
      {contextHolder}
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    </>
  );
}
