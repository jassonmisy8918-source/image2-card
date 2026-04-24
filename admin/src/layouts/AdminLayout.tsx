import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { Button, Layout, Menu, Space, Tag, Typography, message } from 'antd';

import { getCachedAuthSession, hasAccessToken, logout } from '@/api/auth';
import { getApiErrorMessage, registerUnauthorizedHandler } from '@/api/http';
import { appRouteTable } from '@/router/routes';

const { Header, Sider, Content } = Layout;

export function AdminLayout(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const [messageApi, contextHolder] = message.useMessage();
  const [logoutLoading, setLogoutLoading] = useState(false);
  const tokenReady = hasAccessToken();
  const session = getCachedAuthSession();
  const menuItems = appRouteTable.map((route) => ({
    key: route.path,
    label: route.label
  }));

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      messageApi.error('Login has expired. Please sign in again.');
      navigate('/login', {
        replace: true,
        state: { from: location.pathname }
      });
    });
  }, [location.pathname, messageApi, navigate]);

  const handleLogout = async (): Promise<void> => {
    setLogoutLoading(true);

    try {
      await logout();
      messageApi.success('Signed out successfully.');
    } catch (error) {
      messageApi.warning(getApiErrorMessage(error, 'Signed out locally because the server logout request failed.'));
    } finally {
      setLogoutLoading(false);
      navigate('/login', { replace: true });
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <Sider breakpoint="lg" collapsedWidth="0" theme="light" width={244}>
        <div className="admin-brand">
          <Typography.Title level={4} style={{ margin: 0 }}>
            Images2 Pro
          </Typography.Title>
          <Typography.Text type="secondary">Admin Console</Typography.Text>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(String(key))}
        />
      </Sider>
      <Layout>
        <Header className="admin-header">
          <Space size="middle">
            <Tag color={tokenReady ? 'success' : 'default'}>{tokenReady ? 'Signed in' : 'No token'}</Tag>
            {session?.admin?.email ? <Typography.Text>{session.admin.email}</Typography.Text> : null}
            <Typography.Text type="secondary">
              Secrets are submitted to backend APIs only and are not stored in localStorage.
            </Typography.Text>
            <Button onClick={() => void handleLogout()} loading={logoutLoading}>
              Sign out
            </Button>
          </Space>
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
