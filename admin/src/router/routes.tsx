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
import { ServerValidationPage } from '@/pages/validation/ServerValidationPage';
import { SupportTicketsPage } from '@/pages/support/SupportTicketsPage';
import { SupportTroubleshootingPage } from '@/pages/support/SupportTroubleshootingPage';
import { UsersPage } from '@/pages/operations/UsersPage';
import { WechatAdConfigPage } from '@/pages/configs/WechatAdConfigPage';
import { WechatMiniappConfigPage } from '@/pages/configs/WechatMiniappConfigPage';
import { WechatPayConfigPage } from '@/pages/configs/WechatPayConfigPage';
import type { AppRouteDefinition, AppRouteGroupKey } from '@/types/router';

export const appRouteGroups: Array<{ key: AppRouteGroupKey; label: string }> = [
  { key: 'overview', label: '工作台' },
  { key: 'validation', label: '验证发布' },
  { key: 'support', label: '客服支持' },
  { key: 'catalog', label: '内容配置' },
  { key: 'configs', label: '系统配置' },
  { key: 'operations', label: '运营管理' }
];

export const appRouteTable: AppRouteDefinition[] = [
  {
    key: 'dashboard',
    path: '/dashboard',
    label: '运营总览',
    group: 'overview',
    requiresAuth: true,
    description: '汇总用户、生成、支付、奖励、配置和存储链路状态。',
    element: <DashboardPage />
  },
  {
    key: 'server-validation',
    path: '/validation/server',
    label: '服务器验证',
    group: 'validation',
    requiresAuth: true,
    description: '集中执行服务器运行检查、接口烟测、导出详情合同和第三方联调门禁。',
    element: <ServerValidationPage />
  },
  {
    key: 'support-troubleshooting',
    path: '/support/troubleshooting',
    label: '客服排障',
    group: 'support',
    requiresAuth: true,
    description: '按用户、订单、任务、流水来源和操作目标快速跳转到运营列表。',
    element: <SupportTroubleshootingPage />
  },
  {
    key: 'support-tickets',
    path: '/support/tickets',
    label: '客服工单',
    group: 'support',
    requiresAuth: true,
    description: '处理小程序用户反馈、问题关联对象和客服回复状态。',
    element: <SupportTicketsPage />
  },
  {
    key: 'categories',
    path: '/catalog/categories',
    label: '分类管理',
    group: 'catalog',
    requiresAuth: true,
    description: '维护首页和模板分类，分类层级限制为两级。',
    element: <CategoriesPage />
  },
  {
    key: 'image-types',
    path: '/catalog/image-types',
    label: '图片类型',
    group: 'catalog',
    requiresAuth: true,
    description: '维护生成模板、示例图、钻石价格、Prompt 和输出参数。',
    element: <ImageTypesPage />
  },
  {
    key: 'miniapp-config',
    path: '/configs/miniapp',
    label: '小程序文案',
    group: 'configs',
    requiresAuth: true,
    description: '配置小程序端展示文案、入口开关和运行时提示。',
    element: <MiniappConfigPage />
  },
  {
    key: 'ai-provider',
    path: '/configs/ai-provider',
    label: 'AI 服务商',
    group: 'configs',
    requiresAuth: true,
    description: '配置 OpenAI 兼容图片生成服务和服务端密钥状态。',
    element: <AiProviderConfigPage />
  },
  {
    key: 'wechat-miniapp',
    path: '/configs/wechat-miniapp',
    label: '微信小程序',
    group: 'configs',
    requiresAuth: true,
    description: '配置小程序 AppID、AppSecret 和服务端登录开关。',
    element: <WechatMiniappConfigPage />
  },
  {
    key: 'cos',
    path: '/configs/cos',
    label: '腾讯 COS',
    group: 'configs',
    requiresAuth: true,
    description: '配置服务端对象存储、上传目录和 CDN 域名。',
    element: <CosConfigPage />
  },
  {
    key: 'wechat-pay',
    path: '/configs/wechat-pay',
    label: '微信支付',
    group: 'configs',
    requiresAuth: true,
    description: '配置微信支付 API v3 商户参数、证书路径和回调地址。',
    element: <WechatPayConfigPage />
  },
  {
    key: 'wechat-ad',
    path: '/configs/wechat-ad',
    label: '微信广告',
    group: 'configs',
    requiresAuth: true,
    description: '配置激励视频广告、每日次数和奖励钻石数。',
    element: <WechatAdConfigPage />
  },
  {
    key: 'reward-rules',
    path: '/configs/reward-rules',
    label: '奖励规则',
    group: 'configs',
    requiresAuth: true,
    description: '配置注册、邀请、广告、首次生成和首次充值奖励。',
    element: <RewardRulesPage />
  },
  {
    key: 'recharge-packages',
    path: '/operations/recharge-packages',
    label: '充值套餐',
    group: 'operations',
    requiresAuth: true,
    description: '维护钻石充值套餐价格、赠送数量和上架状态。',
    element: <RechargePackagesPage />
  },
  {
    key: 'orders',
    path: '/operations/orders',
    label: '支付订单',
    group: 'operations',
    requiresAuth: true,
    description: '查看支付订单、同步支付状态、关闭订单和处理退款。',
    element: <OrdersPage />
  },
  {
    key: 'users',
    path: '/operations/users',
    label: '用户管理',
    group: 'operations',
    requiresAuth: true,
    description: '查看用户账号、邀请关系、登录状态和钻石余额。',
    element: <UsersPage />
  },
  {
    key: 'diamond-ledgers',
    path: '/operations/diamond-ledgers',
    label: '钻石流水',
    group: 'operations',
    requiresAuth: true,
    description: '审计钻石收入、支出、余额变化和来源对象。',
    element: <DiamondLedgersPage />
  },
  {
    key: 'generation-tasks',
    path: '/operations/generation-tasks',
    label: '生成任务',
    group: 'operations',
    requiresAuth: true,
    description: '查看 AI 生成队列、失败原因，并处理重试或退款。',
    element: <GenerationTasksPage />
  },
  {
    key: 'reward-records',
    path: '/operations/reward-records',
    label: '奖励记录',
    group: 'operations',
    requiresAuth: true,
    description: '查看奖励发放历史、来源和失败原因。',
    element: <RewardRecordsPage />
  },
  {
    key: 'ai-call-logs',
    path: '/operations/ai-call-logs',
    label: 'AI 调用日志',
    group: 'operations',
    requiresAuth: true,
    description: '审计 AI 服务商请求、响应、耗时和错误信息。',
    element: <AiCallLogsPage />
  },
  {
    key: 'admin-operation-logs',
    path: '/operations/admin-operation-logs',
    label: '操作日志',
    group: 'operations',
    requiresAuth: true,
    description: '查看管理端操作、目标对象、IP 和请求载荷。',
    element: <AdminOperationLogsPage />
  }
];

export const defaultRoutePath = appRouteTable[0]?.path ?? '/dashboard';
