import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { Button, Layout, Menu, Space, Tag, Typography, message } from 'antd';
import type { MenuProps } from 'antd';

import { getCachedAuthSession, hasAccessToken, logout } from '@/api/auth';
import { getApiErrorMessage, registerUnauthorizedHandler } from '@/api/http';
import { appRouteGroups, appRouteTable } from '@/router/routes';

const { Header, Sider, Content } = Layout;

export function AdminLayout(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const [messageApi, contextHolder] = message.useMessage();
  const [logoutLoading, setLogoutLoading] = useState(false);
  const tokenReady = hasAccessToken();
  const session = getCachedAuthSession();
  const currentRoute = appRouteTable.find((route) => route.path === location.pathname) ?? appRouteTable[0];
  const menuItems: MenuProps['items'] = appRouteGroups.map((group) => ({
    key: group.key,
    label: group.label,
    type: 'group',
    children: appRouteTable
      .filter((route) => route.group === group.key)
      .map((route) => ({
        key: route.path,
        label: route.label,
        title: route.description
      }))
  }));

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      messageApi.error('登录已过期，请重新登录。');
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
      messageApi.success('已退出登录。');
    } catch (error) {
      messageApi.warning(getApiErrorMessage(error, '服务端退出失败，已清理本地登录态。'));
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
          <Typography.Text type="secondary">管理后台</Typography.Text>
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
          <div className="admin-page-heading">
            <Typography.Text type="secondary">当前位置</Typography.Text>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {currentRoute?.label ?? '管理后台'}
            </Typography.Title>
            <Typography.Text type="secondary">{currentRoute?.description ?? '管理端页面'}</Typography.Text>
          </div>
          <Space size="middle">
            <Tag color={tokenReady ? 'success' : 'default'}>{tokenReady ? '已登录' : '未登录'}</Tag>
            {session?.admin?.email ? <Typography.Text>{session.admin.email}</Typography.Text> : null}
            <Typography.Text type="secondary">
              密钥仅提交到后端接口，不写入 localStorage。
            </Typography.Text>
            <Button onClick={() => void handleLogout()} loading={logoutLoading}>
              退出登录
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
