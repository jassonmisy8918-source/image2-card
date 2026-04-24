import { createBrowserRouter } from 'react-router-dom';

import { AdminLayout } from '@/layouts/AdminLayout';
import { LoginPage } from '@/pages/login/LoginPage';

import { AuthGuard } from './AuthGuard';
import { appRouteTable, defaultRoutePath } from './routes';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />
  },
  {
    path: '/',
    element: <AdminLayout />,
    children: [
      {
        index: true,
        loader: async () => Response.redirect(new URL(defaultRoutePath, window.location.origin), 302)
      },
      ...appRouteTable.map((route) => ({
        path: route.path.replace(/^\//, ''),
        element: (
          <AuthGuard route={route}>
            {route.element}
          </AuthGuard>
        )
      }))
    ]
  }
]);
