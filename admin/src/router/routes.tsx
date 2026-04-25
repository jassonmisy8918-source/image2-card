import { AiCallLogsPage } from '@/pages/operations/AiCallLogsPage';
import { AdminOperationLogsPage } from '@/pages/operations/AdminOperationLogsPage';
import { AiProviderConfigPage } from '@/pages/configs/AiProviderConfigPage';
import { CategoriesPage } from '@/pages/catalog/CategoriesPage';
import { CosConfigPage } from '@/pages/configs/CosConfigPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { DiamondLedgersPage } from '@/pages/operations/DiamondLedgersPage';
import { GenerationTasksPage } from '@/pages/operations/GenerationTasksPage';
import { ImageTypesPage } from '@/pages/catalog/ImageTypesPage';
import { MiniappConfigPage } from '@/pages/configs/MiniappConfigPage';
import { OrdersPage } from '@/pages/operations/OrdersPage';
import { RechargePackagesPage } from '@/pages/operations/RechargePackagesPage';
import { RewardRecordsPage } from '@/pages/operations/RewardRecordsPage';
import { RewardRulesPage } from '@/pages/configs/RewardRulesPage';
import { UsersPage } from '@/pages/operations/UsersPage';
import { WechatAdConfigPage } from '@/pages/configs/WechatAdConfigPage';
import { WechatMiniappConfigPage } from '@/pages/configs/WechatMiniappConfigPage';
import { WechatPayConfigPage } from '@/pages/configs/WechatPayConfigPage';
import type { AppRouteDefinition } from '@/types/router';

export const appRouteTable: AppRouteDefinition[] = [
  {
    key: 'dashboard',
    path: '/dashboard',
    label: 'Dashboard',
    requiresAuth: true,
    description: 'Operational metrics and quick checks.',
    element: <DashboardPage />
  },
  {
    key: 'categories',
    path: '/catalog/categories',
    label: 'Categories',
    requiresAuth: true,
    description: 'Two-level category management.',
    element: <CategoriesPage />
  },
  {
    key: 'image-types',
    path: '/catalog/image-types',
    label: 'Image Types',
    requiresAuth: true,
    description: 'Prompt, pricing, sample image, and output settings.',
    element: <ImageTypesPage />
  },
  {
    key: 'miniapp-config',
    path: '/configs/miniapp',
    label: 'Miniapp Config',
    requiresAuth: true,
    description: 'Public miniapp copy and runtime switches.',
    element: <MiniappConfigPage />
  },
  {
    key: 'ai-provider',
    path: '/configs/ai-provider',
    label: 'AI Provider',
    requiresAuth: true,
    description: 'OpenAI-compatible provider settings.',
    element: <AiProviderConfigPage />
  },
  {
    key: 'wechat-miniapp',
    path: '/configs/wechat-miniapp',
    label: 'WeChat Miniapp',
    requiresAuth: true,
    description: 'Mini program AppID and AppSecret for server-side login.',
    element: <WechatMiniappConfigPage />
  },
  {
    key: 'cos',
    path: '/configs/cos',
    label: 'Tencent COS',
    requiresAuth: true,
    description: 'Server-side COS storage settings.',
    element: <CosConfigPage />
  },
  {
    key: 'wechat-pay',
    path: '/configs/wechat-pay',
    label: 'WeChat Pay',
    requiresAuth: true,
    description: 'WeChat Pay API v3 merchant settings.',
    element: <WechatPayConfigPage />
  },
  {
    key: 'wechat-ad',
    path: '/configs/wechat-ad',
    label: 'WeChat Ads',
    requiresAuth: true,
    description: 'Rewarded video ad settings.',
    element: <WechatAdConfigPage />
  },
  {
    key: 'reward-rules',
    path: '/configs/reward-rules',
    label: 'Reward Rules',
    requiresAuth: true,
    description: 'Registration, invite, ad, first generation, and first recharge rewards.',
    element: <RewardRulesPage />
  },
  {
    key: 'recharge-packages',
    path: '/operations/recharge-packages',
    label: 'Recharge Packages',
    requiresAuth: true,
    description: 'Diamond recharge package pricing and availability.',
    element: <RechargePackagesPage />
  },
  {
    key: 'orders',
    path: '/operations/orders',
    label: 'Orders',
    requiresAuth: true,
    description: 'Payment order management.',
    element: <OrdersPage />
  },
  {
    key: 'users',
    path: '/operations/users',
    label: 'Users',
    requiresAuth: true,
    description: 'User accounts and balances.',
    element: <UsersPage />
  },
  {
    key: 'diamond-ledgers',
    path: '/operations/diamond-ledgers',
    label: 'Diamond Ledgers',
    requiresAuth: true,
    description: 'Diamond balance audit trail.',
    element: <DiamondLedgersPage />
  },
  {
    key: 'generation-tasks',
    path: '/operations/generation-tasks',
    label: 'Generation Tasks',
    requiresAuth: true,
    description: 'AI generation task queue and states.',
    element: <GenerationTasksPage />
  },
  {
    key: 'reward-records',
    path: '/operations/reward-records',
    label: 'Reward Records',
    requiresAuth: true,
    description: 'Reward grant history.',
    element: <RewardRecordsPage />
  },
  {
    key: 'ai-call-logs',
    path: '/operations/ai-call-logs',
    label: 'AI Call Logs',
    requiresAuth: true,
    description: 'Provider call payload and error audit logs.',
    element: <AiCallLogsPage />
  },
  {
    key: 'admin-operation-logs',
    path: '/operations/admin-operation-logs',
    label: 'Operation Logs',
    requiresAuth: true,
    description: 'Admin operation audit trail.',
    element: <AdminOperationLogsPage />
  }
];

export const defaultRoutePath = appRouteTable[0]?.path ?? '/dashboard';
