# Images2 Pro 管理后台

React + Ant Design 管理端，独立于 `backend` 与 `miniapp`，仅通过管理端 API 读取和提交数据。

## 已包含

- Vite + React + TypeScript 基础工程。
- Ant Design 中文 locale、主题、布局、分组导航和当前页面说明。
- `axios` client 与统一 `Authorization: Bearer <token>` 注入。
- 登录、会话恢复、受保护路由校验和退出登录。
- 运营总览、分类、图片类型、运行时配置、服务商配置、支付配置和运营列表页面。
- 统一的错误提示、状态标签、分页表格、CSV 导出和 JSON 预览工具。

## 路由入口

| 分组 | 页面 |
| --- | --- |
| 工作台 | 运营总览 |
| 内容配置 | 分类管理、图片类型 |
| 系统配置 | 小程序文案、AI 服务商、微信小程序、腾讯 COS、微信支付、微信广告、奖励规则 |
| 运营管理 | 充值套餐、支付订单、用户管理、钻石流水、生成任务、奖励记录、AI 调用日志、操作日志 |

路由入口由 `src/router/routes.tsx` 集中声明，当前没有 `RoutePlaceholder` 占位入口。

## 管理端 API

接口基地址默认为 `/admin`，可通过 `VITE_API_BASE_URL` 覆盖。

| 模块 | 方法与路径 |
| --- | --- |
| 鉴权 | `POST /login`、`GET /me`、`POST /logout` |
| 内容 | `GET/POST /categories`、`PUT /categories/:id`、`GET/POST /image-types`、`PUT /image-types/:id` |
| 配置 | `GET/PUT /configs/miniapp`、`GET/PUT /configs/ai-provider`、`GET/PUT /configs/wechat-miniapp`、`GET/PUT /configs/cos`、`GET/PUT /configs/wechat-pay`、`POST /configs/wechat-pay/download-certificate`、`GET/PUT /configs/wechat-ad` |
| 奖励规则 | `GET /reward-rules`、`GET/PUT /reward-rules/:type` |
| 充值套餐 | `GET/POST /recharge-packages`、`GET/PUT /recharge-packages/:id`、`GET /recharge-packages/export` |
| 订单 | `GET /orders`、`GET /orders/:id`、`GET /orders/export`、`POST /orders/:id/refund`、`POST /orders/:id/sync`、`POST /orders/:id/close`、`POST /orders/:id/refund/query` |
| 用户 | `GET /users`、`GET /users/:id`、`GET /users/export`、`POST /users/:id/diamonds/adjust` |
| 生成任务 | `GET /generation-tasks`、`GET /generation-tasks/:id`、`GET /generation-tasks/export`、`POST /generation-tasks/:id/retry`、`POST /generation-tasks/:id/refund` |
| 审计列表 | `GET /diamond-ledgers`、`GET /diamond-ledgers/export`、`GET /reward-records`、`GET /reward-records/export`、`GET /ai-call-logs`、`GET /ai-call-logs/:id`、`GET /ai-call-logs/export`、`GET /admin-operation-logs`、`GET /admin-operation-logs/export` |

## 鉴权与敏感信息约定

- `POST /admin/login` 获取 access token，受保护页面进入时通过 `/admin/me` 校验会话。
- `POST /admin/logout` 退出当前服务端会话，前端同时清理本地缓存。
- 当前允许持久化 access token，存储位置为 `localStorage`。
- 不要把密码、refresh secret、第三方密钥等敏感信息写入 `localStorage`。
- 服务商、COS、微信支付等密钥只在提交时发送给后端；表单留空时不会覆盖服务端已有密钥。

## 启动

```bash
cd admin
npm install
npm run dev
```

默认开发端口为 `5174`。
