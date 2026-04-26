# Image Card 开发交接文档

更新时间：2026-04-24

本文用于换电脑或隔天继续开发时快速恢复上下文。当前仓库包含三端：

- `backend`：Laravel 11 API 服务，负责鉴权、配置、COS、AI、支付、奖励、钻石账本和运营接口。
- `admin`：React + Ant Design 管理后台，负责配置和运营管理。
- `miniapp`：uni-app + Vue 3 + TypeScript 微信小程序，负责用户侧页面、充值、奖励、上传和生成链路。

## 当前策略

- 今天后半段按用户要求优先补功能点，不跑 Docker、不做真实数据联调、不做整体测试。
- 主进程按 CEO 模式统筹，业务代码主要由后端、小程序、管理端 3 个 subagent 分 lane 完成。
- 小程序 UI 必须按根目录 `ui-figma.json` 和 `ui-figma.md`，并遵守 `.codex/skills/miniapp-ui-figma-rules/SKILL.md`。
- 进度报告必须遵守 `.codex/skills/project-progress-report/SKILL.md`。

## 当前总体进度

| 模块 | 完成度 | 状态 |
| --- | ---: | --- |
| 后端 Laravel API | 75% | 核心鉴权、配置、COS 上传闭环、AI Provider 骨架、微信登录、微信支付下单/回调骨架、广告奖励、邀请、充值、运营接口已大幅补齐；真实微信支付退款、查单、关单和全链路联调未完成。 |
| 管理后台 React | 70% | 配置页、运营列表页、充值套餐、订单、用户、任务、流水、奖励记录、AI 日志和运营总览已补齐主要入口；真实数据加载、分页和交互细节未整体验证。 |
| 小程序 uni-app | 75% | 5 tab、首页、分类、创作、结果、充值、广告奖励、邀请、我的、历史、订单、流水等页面已按 Figma 规则补齐并接入主要 API 骨架；未编译、未真机预览、未联调。 |
| 文档/规则 | 85% | 项目交接、架构边界、CEO subagent 工作流、小程序 Figma 规则和进度报告规则已落地；仍需在服务器验证后补充部署和联调文档。 |

当前不是可上线版本。它是“主要功能代码已补齐，但未完成服务器级验证和真实第三方联调”的阶段。

## 2026-04-25 更新：微信支付 P0 闭环补齐

本轮按交接文档建议继续补微信支付退款、查单、关单和平台证书下载功能，仍然没有启动 Docker、没有真实微信支付联调。

后端新增/调整：

- `WechatPayService` 增加订单查单：调用 `GET /v3/pay/transactions/out-trade-no/{out_trade_no}?mchid=...`，同步支付状态。
- `WechatPayService` 增加关单：调用 `POST /v3/pay/transactions/out-trade-no/{out_trade_no}/close`，仅允许关闭 `pending` 订单。
- `WechatPayService` 将后台退款从本地骨架升级为微信支付退款请求：调用 `POST /v3/refund/domestic/refunds`。
- 退款成功前不冲正钻石；微信退款状态为 `SUCCESS` 后才扣回订单对应钻石并标记 `refunded`。
- 退款中状态保存为 `refund_pending`，退款异常保存为 `refund_failed`，可通过退款查询继续同步。
- 增加退款查询：调用 `GET /v3/refund/domestic/refunds/{out_refund_no}`。
- 增加平台证书下载：调用 `GET /v3/certificates`，用 API v3 Key 解密证书并写入 `storage/app/wechat-pay/platform_cert_{serial}.pem`。
- 平台证书下载后写入 `system_configs`，供支付回调验签读取。
- 支付回调验签补了 5 分钟时间偏移检查。
- 新增迁移 `2026_04_25_000000_extend_wechat_pay_order_lifecycle.php`，保存退款单号、微信退款单号、退款状态、退款请求时间、查单 payload、关单 payload。

管理端新增/调整：

- 订单管理增加“查单”“关单”“退款”“查退款”操作。
- 订单详情展示退款单号、微信退款单号、退款状态、退款原因、退款发起时间、退款完成时间。
- 微信支付配置页增加“下载平台证书”按钮，调用后端证书下载接口。
- 状态标签补充 `refund_pending` 和 `refund_failed`。

仍未验证：

- 本机没有 `php` 命令，且按用户要求未启动 Docker，所以 PHP 语法和 PHPUnit 未跑。
- 未使用真实商户号、私钥、API v3 Key、平台证书和微信支付订单联调。
- 微信支付 API 请求签名、退款、查单、关单、平台证书解密仍需服务器环境真实验证。

## 本日新增重点

### 1. 后端

本日后端 lane 主要补齐：

- `GET /api/ad-rewards/profile`：返回广告启用状态、广告位 ID、奖励钻石、每日上限、今日已领等，不向小程序下发敏感配置。
- 充值套餐接口兼容 `amount_cents`，增加套餐描述字段，返回 camelCase/snake_case 兼容字段。
- 充值下单返回 `payment`、`payment_params`、`pay_params` 兼容字段，方便小程序侧对接微信支付参数。
- 新增后台订单详情和本地退款入口：`POST /admin/orders/{paymentOrder}/refund`。
- 后台运营列表补筛选：订单、生成任务、奖励记录、AI 日志、操作日志、钻石流水、用户列表。
- 补齐后台详情路由对应方法：订单详情、生成任务详情、用户详情。
- COS、AI、微信登录、微信支付等服务层在前序开发中已按“配置来自后台、密钥只留后端”的方向补齐骨架。

主要相关文件：

- `backend/app/Http/Controllers/Miniapp/AdRewardController.php`
- `backend/app/Http/Controllers/Miniapp/RechargeController.php`
- `backend/app/Http/Controllers/Miniapp/MeController.php`
- `backend/app/Http/Controllers/Admin/AdminOrderController.php`
- `backend/app/Http/Controllers/Admin/AdminOperationController.php`
- `backend/app/Http/Controllers/Admin/AdminLedgerController.php`
- `backend/app/Http/Controllers/Admin/AdminUserController.php`
- `backend/app/Services/CosStorageService.php`
- `backend/app/Services/AiProviderService.php`
- `backend/app/Services/WechatAuthService.php`
- `backend/app/Services/WechatPayService.php`
- `backend/app/Services/RewardService.php`
- `backend/app/Services/ConfigService.php`
- `backend/routes/api.php`
- `backend/database/migrations/2026_04_24_000300_extend_recharge_operations_tables.php`

### 2. 管理后台

本日管理端 lane 主要补齐：

- 运营总览改为调用现有管理端接口，汇总用户、排队任务、已支付订单、奖励记录等数据。
- 总览页展示微信小程序、AI、COS、支付、广告、充值套餐、流水、AI 日志等配置/数据状态。
- 用户人工调钻 payload 字段修正为后端兼容的 `remark`。
- 已保留并对齐现有配置/运营入口：
  - 小程序配置
  - 微信小程序配置
  - COS 配置
  - AI Provider 配置
  - 微信广告配置
  - 微信支付配置
  - 充值套餐
  - 订单管理
  - 用户管理
  - 生成任务
  - 钻石流水
  - 奖励记录
  - AI 调用日志

主要相关文件：

- `admin/src/pages/dashboard/DashboardPage.tsx`
- `admin/src/pages/operations/UsersPage.tsx`
- `admin/src/pages/operations/RechargePackagesPage.tsx`
- `admin/src/pages/operations/OrdersPage.tsx`
- `admin/src/pages/operations/GenerationTasksPage.tsx`
- `admin/src/pages/operations/DiamondLedgersPage.tsx`
- `admin/src/pages/operations/RewardRecordsPage.tsx`
- `admin/src/pages/operations/AiCallLogsPage.tsx`
- `admin/src/api/config.ts`
- `admin/src/api/operations.ts`
- `admin/src/router/routes.tsx`
- `admin/src/types/config.ts`
- `admin/src/types/operations.ts`

### 3. 小程序

本日小程序 lane 主要补齐：

- `miniapp/pages.json` 和 `miniapp/src/pages.json` 补齐 5 tab 和页面注册，使用中文标题与紫色选中态。
- `CenterCreateTab.vue` 补齐中间“创作”强调按钮。
- `stores/config.ts` 统一默认运行配置、中文文案、钻石、充值、奖励、结果和记录页面文案。
- 已补齐或重写主要页面：
  - 首页
  - 分类
  - 创作/上传
  - 生成状态/结果
  - 充值中心
  - 广告奖励
  - 邀请好友
  - 我的
  - 生成历史
  - 订单记录
  - 充值记录
  - 钻石流水
  - 模板列表
  - 模板详情
  - 登录页
- 广告奖励读取 `/api/ad-rewards/profile`，广告位 ID 只来自后端 profile，不再硬编码测试广告位。
- 充值读取 `/api/recharge/packages`，下单使用 `/api/recharge/orders`，微信支付参数只使用后端返回值。
- 生成链路继续使用上传、创建生成任务、查询详情、重试等现有 API 封装。
- 小程序未加入任何 AI Key、COS Secret、微信支付密钥、COS 签名算法或 AppSecret。

主要相关文件：

- `miniapp/src/pages/home/index.vue`
- `miniapp/src/pages/category/index.vue`
- `miniapp/src/pages/generate/upload/index.vue`
- `miniapp/src/pages/generate/status/index.vue`
- `miniapp/src/pages/rewards/ad/index.vue`
- `miniapp/src/pages/rewards/invite/index.vue`
- `miniapp/src/pages/profile/index.vue`
- `miniapp/src/pages/history/index.vue`
- `miniapp/src/pages/orders/index.vue`
- `miniapp/src/pages/recharge-records/index.vue`
- `miniapp/src/pages/wallet/balance/index.vue`
- `miniapp/src/pages/wallet/diamond-records/index.vue`
- `miniapp/src/components/CenterCreateTab.vue`
- `miniapp/src/stores/config.ts`
- `miniapp/src/styles/common.scss`
- `miniapp/uni.scss`

## 配置归属原则

所有敏感配置和业务可调参数都应由管理后台配置、后端保存和执行：

- 腾讯 COS：SecretId、SecretKey、Bucket、Region、访问域名、存储路径、签名和上传逻辑都在后端。
- AI Provider：API Key、Base URL、模型名、超时、最大 token、启用状态都在后端/管理后台。
- 微信小程序：AppID、AppSecret 等只在后端和管理后台配置，小程序不保存 AppSecret。
- 微信支付：商户号、证书序列号、私钥、API v3 Key、通知地址都在后端/管理后台。
- 微信广告：广告位 ID、奖励钻石、每日上限、启用状态由管理后台配置，后端 profile 下发小程序需要的非敏感字段。
- 充值套餐、奖励规则、邀请规则、首充/注册/广告奖励都应由管理后台配置。

小程序只消费后端下发的运行配置和接口结果，不写死密钥、不实现 COS 签名、不暴露支付签名算法。

## 当前验证状态

今天后半段按用户要求未跑以下动作：

- 未启动 Docker。
- 未跑 Laravel PHPUnit。
- 未跑 admin build/typecheck。
- 未跑 miniapp build/typecheck。
- 未接真实微信、COS、AI、支付、广告数据。

已知只读汇总：

```powershell
git status --short -- . ':!.omx'
git diff --stat -- . ':!.omx'
git diff --name-only -- . ':!.omx'
```

结果概况：

- 71 个已跟踪文件变更。
- 约 6145 行新增、540 行删除。
- 另有新增页面、API 封装、迁移、测试文件和 `.codex/skills` 文件未跟踪。
- Git 输出大量 LF/CRLF 转换警告，后续提交前需要确认换行策略。

历史验证说明：

- 在今天切换到“先补功能、不测试”策略前，曾跑通过后端 PHPUnit、管理端构建、小程序 typecheck/build，但这些结果不能覆盖本轮之后的大量新增改动。
- 后端 subagent 本轮只报告做过 `git diff --check -- backend` 和 UTF-8 静态扫描。
- 管理端 subagent 本轮只报告做过 LSP diagnostics。
- 小程序 subagent 本轮只报告做过敏感配置、硬编码广告位、明显乱码静态扫描。

## 已知风险

- 微信支付真实退款、查单、关单和平台证书自动拉取仍未完成。
- 后台订单退款目前更接近本地退款/扣回钻石骨架，不是完整微信支付退款闭环。
- 微信小程序广告组件、广告完成回调和后端 reward token 防重仍需真机验证。
- COS 上传和 AI 生成虽然已补齐服务层代码，但仍需真实配置、真实文件和队列环境验证。
- 管理端多个列表依赖后端分页、筛选和 total 字段，未做真实接口运行验证。
- 小程序页面未编译、未真机预览，可能有 uni-app 平台细节、样式或类型问题。
- `pages/static-showcase/index.vue` 未注册到 `pages.json`，当前重点是业务页面，不是静态原型页。
- 当前工作树未提交，且包含多路 subagent 生成的大范围改动，提交前需要人工或 agent 做一次集中 code review。

## 下次继续开发建议

优先级建议如下：

### P0：补完微信支付闭环

1. 完成微信支付真实退款 API。
2. 补查单、关单、退款单查询。
3. 补平台证书自动拉取和验签缓存。
4. 将后台退款从“本地骨架”升级为“微信退款成功后再扣回/冲正”。
5. 补失败重试、幂等和操作日志。

### P1：服务器级整体验证

1. 在服务器或性能足够的机器上启动 Docker/数据库/Redis/队列。
2. 跑 Laravel migration 和 PHPUnit。
3. 跑 admin typecheck/build。
4. 跑 miniapp typecheck/build:mp-weixin。
5. 用真实或沙箱配置联调 COS、AI、微信登录、微信支付、广告奖励。

### P2：接口契约对齐

1. 对齐管理端和后端的分页、筛选、详情字段。
2. 对齐小程序充值、广告奖励、生成任务、订单、流水字段。
3. 固化 API 响应类型，减少 camelCase/snake_case 双写的长期维护成本。

### P3：上线准备

1. 整理 `.env.example` 和部署文档。
2. 补 Docker Compose：MySQL、Redis、Laravel queue。
3. 做安全 review：管理端 token、敏感字段响应、签名算法、回调验签、操作审计。
4. 做视觉 QA：小程序按 `ui-figma.json` 和 `ui-figma.md` 逐页检查。

## 下次开工推荐指令

如果继续补功能，建议直接从这里开始：

```text
继续补微信支付真实退款/查单/关单和平台证书自动拉取；仍然先不跑 Docker，先把功能代码补齐，最后服务器上整体验证。
```

如果准备验证，建议直接从这里开始：

```text
开始服务器整体验证：先跑后端迁移和 PHPUnit，再跑 admin build/typecheck，再跑 miniapp build:mp-weixin，最后做 COS、AI、支付、广告奖励真实链路联调。
```

## 2026-04-25 Backend update: payment audit and operations config closure

This backend-only pass did not start Docker, did not run PHPUnit, and did not perform real third-party integration.

- Payment admin actions now write success and failure operation logs for sync, close, refund, refund query, and platform certificate download.
- `WechatPayService` now preserves refund idempotency with a stable `refund_no`, stores retry/failure metadata under payment order payloads, and retries transient WeChat Pay 429/5xx/connection failures once.
- Miniapp payment order responses now hide operational payload fields by default; admin order responses opt in to `prepay/query/notify/close/refund` payload aliases.
- Reward rule configuration now has admin read APIs for `registration`, `invite`, `first_generation`, `first_recharge`, and `ad`, so invite/ad/recharge reward operations are readable as well as writable.
- AI Provider `extra` responses recursively redact secret/token/password/auth keys; WeChat Pay config responses mask raw PEM content in `private_key_path` and expose `has_private_key` instead.

## 2026-04-25 Integrated update: refund notify, operations exports, and miniapp continuity

This pass used three native subagents plus main-process integration. It intentionally did not start Docker, run real WeChat/COS/AI/ad callbacks, or perform browser/DevTools validation on this laptop.

- Backend now has `POST /api/wechat-pay/refund-notify` and a shared WeChat Pay notify controller for payment/refund callbacks.
- `WechatPayService` now reuses notify signature/decrypt handling for payment and refund callbacks, stores refund notify payloads, records notify failures on the related payment order, and sends refund requests with a configurable `notify_url`.
- Admin order detail responses expose refund notify status/payload and payment/refund notify failure payload aliases for support diagnostics.
- Admin operations now support CSV exports for orders, reward records, diamond ledgers, and admin operation logs; routes are registered at `/admin/orders/export`, `/admin/reward-records/export`, `/admin/diamond-ledgers/export`, and `/admin/admin-operation-logs/export`.
- Admin list endpoints now honor `per_page` with a server cap, matching the management UI page-size controls.
- Admin operation-log filtering now accepts `target_type` and `target_id`, matching the UI filter fields.
- Admin operations pages now include current-filter export, copy JSON, readable detail drawers, and cleaner pagination/filter parameter handling.
- Miniapp recharge flow now refreshes balance after payment attempts, shows success/pending/failure sync hints, and links users to recharge/order records.
- Miniapp generation status/history now adds task-list navigation and failed-task retry entry points.
- Miniapp reward pages now load backend-driven ad/invite rules with error and fallback states, without hardcoded reward amounts.
- Added `admin/.env.example`, `miniapp/.env.example`, and `docs/server-validation-checklist.md` for server-side verification.

Current non-Docker verification:

```powershell
git diff --check -- . ':!.omx'
$files = git diff --name-only -- . ':!.omx'; foreach ($file in $files) { if (Test-Path -LiteralPath $file -PathType Leaf) { Select-String -LiteralPath $file -Pattern '<<<<<<<|=======|>>>>>>>' } }
where.exe php
```

Additional file-level diagnostics:

- Admin key files: `operations.ts`, `OrdersPage.tsx`, `AdminOperationLogsPage.tsx`, `DiamondLedgersPage.tsx`, `tableHelpers.tsx`, `operations.ts` types all reported `diagnosticCount=0` through OMX code-intel.
- Miniapp key files: `normalize.ts` and `types/order.ts` reported `diagnosticCount=0` through OMX code-intel.

Known remaining gaps:

- Local PHP is still unavailable (`where.exe php` reports not found), so PHP syntax checks, Laravel route loading, migrations, and PHPUnit remain deferred.
- Real WeChat Pay payment notify, refund notify, refund query, close order, platform certificate, COS upload, AI generation, and ad reward flows still need server/sandbox validation.
- Admin and miniapp UI flows have not been browser/DevTools tested in this pass.
- Export endpoints currently return CSV capped at 5000 rows per request; if larger exports are needed, move to queued export jobs later.

## 2026-04-25 Integrated update: P2 API contract alignment

This pass continued feature completion after commit `c6964c5`, using three native subagents for backend, admin, and miniapp lanes. It still did not start Docker, run PHP tests, or use real WeChat/COS/AI/ad data.

- Backend pagination now uses configurable `per_page`, `page_size`, or `pageSize` with caps instead of hardcoded list sizes across admin catalog/user endpoints, miniapp image types, and miniapp `me/*` record endpoints.
- Miniapp record APIs now support useful filters such as status, type, source type, package ID, image type ID, and date ranges where applicable.
- Backend response contracts now include more snake_case/camelCase aliases for recharge packages, payment orders, generation tasks, diamond ledgers, ad rewards, invite rewards, and payment params.
- Backend miniapp-facing default titles for reward and diamond ledger rows were switched to Chinese fallback text to avoid English UI leakage.
- Admin operations pages now consume existing backend detail endpoints for generation tasks and users, remove fields the backend does not provide, and show refund notify/failure payloads where available.
- Admin AI logs, recharge packages, generation tasks, users, orders, and diamond ledgers now have tighter JSON copy/detail handling without adding front-end-only fake export endpoints.
- Miniapp runtime config normalization now accepts both snake_case and camelCase keys and keeps Figma-required Chinese copy fallbacks for result, profile, recharge, reward, invite, history, order, and wallet pages.
- Miniapp template detail to create flow now has a storage-backed tab jump handoff so selected templates reach the create tab reliably.

Current non-Docker verification:

```powershell
git diff --check -- . ':!.omx'
$files = git diff --name-only -- . ':!.omx'; foreach ($file in $files) { if (Test-Path -LiteralPath $file -PathType Leaf) { Select-String -LiteralPath $file -Pattern '<<<<<<<|=======|>>>>>>>' } }
Get-ChildItem -Path .\backend\app,.\backend\routes -Recurse -Filter *.php | Select-String -Pattern 'paginate\([0-9]'
where.exe php
```

Additional file-level diagnostics:

- Admin key files: `operations.ts`, `GenerationTasksPage.tsx`, `RechargePackagesPage.tsx`, and `UsersPage.tsx` reported `diagnosticCount=0` through OMX code-intel.
- Miniapp key files: `normalize.ts` and `stores/config.ts` reported `diagnosticCount=0` through OMX code-intel.
- Miniapp lane also reported `npm run typecheck` passed before integration.

Known remaining gaps:

- Local PHP is still unavailable, so PHP syntax checks, Laravel route loading, migrations, and PHPUnit remain deferred.
- Browser UI checks, WeChat DevTools checks, payment/refund callbacks, COS, AI, and ad reward real flows remain deferred to the server validation phase.
- Admin export/detail routes for generation tasks, AI logs, users, and recharge packages are now implemented; server-side route loading, auth, CSV output, and browser flows still need validation.

## 2026-04-25 Documentation lane: export/detail contract snapshot

This documentation pass was based on working tree inspection after `7768ecd Stabilize API contracts before server validation`. It did not modify backend/admin/miniapp code, did not start Docker, did not run tests, and did not use real data.

Admin export/detail contract now implemented and still requiring server validation:

- `GET /admin/orders/export`: CSV export for the current order filters, used by `exportOrders`.
- `GET /admin/reward-records/export`: CSV export for the current reward-record filters, used by `exportRewardRecords`.
- `GET /admin/diamond-ledgers/export`: CSV export for the current diamond-ledger filters, used by `exportDiamondLedgers`.
- `GET /admin/admin-operation-logs/export`: CSV export for the current operation-log filters, used by `exportAdminOperationLogs`.
- `GET /admin/generation-tasks/export`: CSV export for the current generation-task filters, used by `exportGenerationTasks`.
- `GET /admin/ai-call-logs/export`: CSV export for the current AI-call-log filters, used by `exportAiCallLogs`.
- `GET /admin/users/export`: CSV export for the current user filters, used by `exportUsers`.
- `GET /admin/recharge-packages/export`: CSV export for the current recharge-package filters, used by `exportRechargePackages`.
- `GET /admin/orders/{paymentOrder}`: order detail drawer data, including operational payment/refund payload aliases where available.
- `GET /admin/generation-tasks/{generationTask}`: generation-task detail drawer data.
- `GET /admin/ai-call-logs/{aiCallLog}`: AI-call-log detail drawer data.
- `GET /admin/users/{user}`: user detail drawer data.
- `GET /admin/recharge-packages/{rechargePackage}`: recharge-package detail drawer data.
- `GET /admin/reward-rules/{type}`: reward-rule detail/config readback for admin configuration flows.

Related mutation/action endpoints that should be checked in the same server pass:

- `POST /admin/orders/{paymentOrder}/sync`
- `POST /admin/orders/{paymentOrder}/close`
- `POST /admin/orders/{paymentOrder}/refund`
- `POST /admin/orders/{paymentOrder}/refund/query`
- `POST /admin/generation-tasks/{generationTask}/retry`
- `POST /admin/generation-tasks/{generationTask}/refund`
- `POST /admin/users/{user}/diamonds/adjust`
- `POST /admin/configs/wechat-pay/download-certificate`

Validation gaps still open for this contract:

- Laravel route loading was not executed locally, so route registration and model binding need `php artisan route:list` and smoke requests on the server.
- CSV response headers, UTF-8/Excel readability, filter parity with list pages, auth protection, and the 5000-row cap still need real API checks.
- Detail drawer payloads were not checked against live backend responses, so null/empty states and operational payload masking still need browser/API validation.
- Generation task, AI log, user, and recharge package exports/details now have backend routes; server validation must confirm route loading, auth, CSV headers, filter parity, and UI mappings.
- Server validation should update this handoff with exact commands, responses, and any contract mismatches found.

Recommended server validation order for this batch:

1. Prepare server `.env` files, database, Redis, queue worker, storage permissions, and admin credentials.
2. Run backend dependency install, migrations, seeders, `php artisan route:list`, and PHPUnit/static checks.
3. Smoke admin auth first: `POST /admin/login`, `GET /admin/me`, and one protected list endpoint.
4. Create or identify known records for paid/pending/refunded orders, reward records, diamond ledgers, operation logs, generation tasks, and users.
5. Validate list/detail endpoints before exports so payload shape problems are caught before CSV checks.
6. Validate each export endpoint with the same filters used by the corresponding list page, then inspect filename, content type, CSV headers, encoding, row count, and cap behavior.
7. Run admin `npm run typecheck` and `npm run build`, then browser-test the detail drawers and export buttons against the verified backend.
8. Only after internal admin contracts pass, continue with WeChat Pay callbacks/refunds, COS upload, AI generation, ad reward, and miniapp DevTools validation.

## 2026-04-25 Integrated update: production guardrails and UI closure

This pass used three native subagents and main-process integration. It still did not start Docker, run real WeChat/COS/AI/payment/ad callbacks, or perform browser/WeChat DevTools validation on this laptop.

- Backend mock WeChat login is now limited to `local` and `testing` environments. Production-like environments must call real `jscode2session` even if `allow_mock_login` is accidentally enabled.
- Backend root route now returns a non-sensitive runtime health summary instead of a placeholder response, and route/auth tests document the expected behavior.
- Backend and project READMEs now list the current API groups, callback endpoints, admin operation surfaces, and server validation expectations.
- Admin UI is now localized further into Chinese for navigation groups, page titles, common auth/API errors, login, categories, image types, reward rules, and dashboard provider labels.
- Admin navigation is grouped into `工作台`, `内容配置`, `系统配置`, and `运营管理`; the old unused `RoutePlaceholder` component was removed.
- Miniapp static design showcase is now registered in both `miniapp/pages.json` and `miniapp/src/pages.json` as `pages/static-showcase/index`, so it can be opened as a Figma visual acceptance page.
- The static showcase note now points back to `ui-figma.json`, `ui-figma.md`, and the shared miniapp token rules.

Current non-Docker verification:

```powershell
git diff --check -- . ':!.omx'
$files = git diff --name-only -- . ':!.omx'; foreach ($file in $files) { if (Test-Path -LiteralPath $file -PathType Leaf) { Select-String -LiteralPath $file -Pattern '^(<<<<<<<|=======|>>>>>>>)' } }
node -e "const fs=require('fs'); for (const f of ['miniapp/pages.json','miniapp/src/pages.json']) { const j=JSON.parse(fs.readFileSync(f,'utf8')); if (!j.pages.some(p=>p.path==='pages/static-showcase/index')) throw new Error(f+' missing static showcase'); console.log(f+': '+j.pages.length+' pages'); }"
where.exe php
where.exe composer
```

Additional file-level diagnostics:

- Admin key files `AdminLayout.tsx`, `routes.tsx`, `CategoriesPage.tsx`, and `RewardRulesPage.tsx` reported `diagnosticCount=0` through OMX code-intel.
- Miniapp static showcase page reported `diagnosticCount=0` through OMX code-intel.
- Admin lane reported `npm run typecheck` and `npm run build` passed before main integration; Vite still warned about chunks larger than 500 kB.
- Miniapp lane reported `npm run typecheck` passed before main integration.

Known remaining gaps:

- Local PHP and Composer are still unavailable, so the new PHP tests were not executed locally.
- Backend route loading, PHPUnit, migrations, real WeChat login, WeChat Pay, COS, AI, ad reward callbacks, admin browser flows, and WeChat DevTools remain deferred to the server validation phase.
- Git continues to print LF/CRLF conversion warnings on touched files.

## 2026-04-25 Integrated update: catalog edit and template consumption closure

This pass used two native subagents plus main-process integration. It did not start Docker, run PHP/Composer commands, connect real backend data, or perform browser/WeChat DevTools validation on this laptop.

- Admin catalog pages now support editing existing categories and image types through the existing forms instead of create-only flows.
- Admin category editing now includes `slug` and `cover_url`; image type editing now preserves JSON `output_params`, price, prompt template, category, sort, and enabled state.
- Backend category validation now rejects reparenting a category that already has children into another category, preserving the documented two-level category invariant.
- Backend image type validation now accepts `output_params` only as a JSON object or array, including JSON-encoded strings; scalar JSON is rejected.
- Miniapp category and template list/detail pages now consume backend category/template aliases such as `cover_url`, `example_image_url`, `price_diamonds`, `output_params`, nested `category`, and enabled/sort metadata.
- Miniapp category UI keeps the Figma-required left sidebar plus two-column template grid, renders child categories with indentation, and uses Chinese price/free labels.
- Architecture docs now record the admin catalog contract and the server-side category-depth invariant.

Current non-Docker verification:

```powershell
git diff --check -- . ':!.omx'
$files = git diff --name-only -- . ':!.omx'; foreach ($file in $files) { if (Test-Path -LiteralPath $file -PathType Leaf) { Select-String -LiteralPath $file -Pattern '^(<<<<<<<|=======|>>>>>>>)' } }
where.exe php
where.exe composer
```

Additional file-level diagnostics:

- Admin catalog files `CategoriesPage.tsx`, `ImageTypesPage.tsx`, and `catalog.ts` reported `diagnosticCount=0` through OMX code-intel.
- Miniapp catalog files `normalize.ts`, `category/index.vue`, `image-types/list/index.vue`, `image-types/detail/index.vue`, and `image.ts` reported `diagnosticCount=0` through OMX code-intel.
- Backend catalog subagent reported `git diff --check` passed for the touched backend/doc files, but PHP syntax and PHPUnit remain deferred because local PHP/Composer are unavailable.
- Miniapp catalog subagent reported `npm run typecheck` passed before integration and a static scan confirmed the shared Figma utility classes used by the catalog pages exist.

Known remaining gaps:

- Local PHP and Composer are still unavailable, so backend syntax checks, route loading, migrations, and PHPUnit remain deferred.
- Admin catalog edit flows still need browser validation against a live backend.
- Miniapp template navigation, preview image rendering, and selected-template handoff still need WeChat DevTools validation with real API data.
- Full COS, AI, WeChat Pay, ad reward, and queue flows remain deferred to the server validation phase.

## 2026-04-25 Miniapp update: offline fallback and local demo generation chain

This pass only touched the miniapp API/store/page surfaces and this handoff note. It did not start WeChat DevTools, did not start Docker, and did not call real COS, AI, WeChat, payment, or backend services.

- Miniapp catalog APIs now fall back to local demo categories and image templates when category/template requests fail, keeping the Figma-required home/category/detail structure populated for local demos.
- Demo templates intentionally use local placeholder initials and Chinese copy only; no COS URL, AI key, WeChat secret, payment key, or signed object-storage data is embedded in the miniapp.
- Upload failures now create a local demo upload record keyed by `uni` storage, so a selected local image can continue into generation without a real upload endpoint.
- Generation create/query/retry/history APIs now support storage-backed `demo-task-*` records, allowing `home -> category -> detail -> upload -> status -> history` to complete locally after request failures.
- The upload page now preserves non-numeric demo template IDs instead of coercing them to `NaN`, while still sending numeric IDs as numbers for normal backend data.
- Home balance loading now keeps a safe local diamond fallback if the balance API is unavailable.

Current non-Docker verification:

```powershell
git diff --check -- miniapp/src/api miniapp/src/stores miniapp/src/pages/generate/upload/index.vue docs/HANDOFF.md
npm run typecheck
```

Known remaining gaps:

- WeChat DevTools, H5 browser interaction, real image picker behavior, and tab navigation were not run on this laptop.
- Docker/backend/COS/AI/WeChat interfaces were not called, so real upload, queue execution, generated image URLs, and persisted server history still need server and DevTools validation.
- Git still reports LF-to-CRLF conversion warnings on touched miniapp files.

## 2026-04-25 Backend update: admin system health self-check

This backend-only pass did not start Docker, did not run real third-party data, and did not submit git changes.

- Added protected `GET /admin/system/health` for server validation prep.
- The endpoint reports non-sensitive status for app runtime, database connectivity, queue connection, pending generation-task count, storage/log path writability, and AI/COS/WeChat miniapp/WeChat Pay/WeChat ad configuration readiness.
- Third-party config output is intentionally boolean/status-oriented. It exposes flags such as `has_api_key`, `has_secret_key`, and `has_api_v3_key`, but not plaintext secrets, encrypted secret columns, PEM content, or payment signing material.
- Added a minimal `config/queue.php` so the generation job queue connection is explicit; current default remains `sync` unless `QUEUE_CONNECTION` is configured, and the health endpoint marks that as `needs_async_worker`.
- Added Feature coverage for route registration and secret non-leak behavior.

Current non-Docker verification:

```powershell
where.exe php
```

Known remaining gaps:

- Local PHP is still unavailable, so PHPUnit, route loading through Artisan, and PHP syntax checks remain deferred to the server/runtime validation phase.
- `GET /admin/system/health` still needs a live authenticated smoke request after server `.env`, database, Redis/queue, and storage permissions are configured.

## 2026-04-25 Backend update: miniapp generation cancel/delete lifecycle

This backend-only pass stayed inside `backend/` and `docs/`. It did not start Docker, did not run PHP/Laravel, did not call real AI/COS/WeChat data, and did not submit git changes.

- Added user-side `POST /api/generations/{generationTask}/cancel`.
- Added user-side `DELETE /api/generations/{generationTask}`.
- Cancel is user-owned only and only accepts `pending` or `queued` tasks. It marks the task `cancelled`, stores the reason in `failure_reason`, sets terminal timestamps, and refunds the deducted diamonds once through the ledger service.
- Delete is user-owned only. It soft-deletes terminal tasks from user history. If the task is still `pending` or `queued`, the backend cancels/refunds it first, then soft-deletes it. `processing` tasks are rejected until provider work finishes.
- `ProcessGenerationTask` now re-checks task status under a row lock before moving a task to `processing`, so already-cancelled queued tasks are skipped instead of being sent to the provider.

Current non-Docker verification:

```powershell
git diff --check -- backend docs
where.exe php
```

Known remaining gaps:

- Local PHP is still unavailable, so PHP syntax checks, route loading, migrations, and PHPUnit remain deferred.
- The new cancel/delete routes still need authenticated API smoke tests against a running Laravel server with queued and terminal generation-task records.

## 2026-04-25 Integrated update: server validation console and static preflight

This pass used two native subagents plus main-process integration. It did not start Docker, did not run PHP/Laravel, and did not call real WeChat/COS/AI/ad/payment services.

- Admin now has a protected `服务器验证` route at `/validation/server`.
- The admin dashboard links to the validation page from the top information banner.
- The validation page shows command order, smoke endpoints, release gates, browser acceptance notes, and handoff update reminders.
- The validation page now calls `GET /admin/system/health` and displays database, queue, storage, app, and third-party configuration readiness using non-sensitive status fields only.
- Added admin API/type wrappers for the health endpoint.
- Added `scripts/preflight-static.ps1` as a repo-level no-Docker preflight for `git diff --check`, conflict-marker scan, PHP/Composer/Node/NPM availability, and optional admin/miniapp typecheck.
- Project README now documents the preflight command.

Current non-Docker verification:

```powershell
npm run typecheck
.\scripts\preflight-static.ps1
```

Additional file-level diagnostics:

- `admin/src/pages/validation/ServerValidationPage.tsx`, `admin/src/api/health.ts`, and `admin/src/types/health.ts` reported `diagnosticCount=0` through OMX code-intel.
- Subagent B reported admin `npm run typecheck` and `npm run build` passed before main-process health integration; Vite still warned about a large chunk.

Known remaining gaps:

- Local PHP and Composer are still unavailable, so `GET /admin/system/health` has not been exercised through a live Laravel runtime on this laptop.
- Admin `/validation/server` still needs browser login/click validation against a running backend.
- Docker, WeChat DevTools, real WeChat Pay, COS, AI, ad reward, queue worker, and callback validation remain deferred to the server phase.

## 2026-04-25 Integrated update: generation task lifecycle and history filters

This pass used two native subagents plus main-process integration. It focused on feature code and intentionally skipped Docker, PHP/Laravel runtime checks, WeChat DevTools, and real third-party data.

- Backend added user-owned task cancellation: `POST /api/generations/{generationTask}/cancel`.
- Backend added user-owned task deletion: `DELETE /api/generations/{generationTask}`.
- Cancelling is limited to `pending` and `queued` tasks, marks the task `cancelled`, stores the reason in `failure_reason`, and refunds deducted diamonds once.
- Deleting terminal tasks soft-deletes them from user history; deleting `pending` or `queued` tasks cancels/refunds first; `processing` tasks are rejected until they finish.
- Queue execution now re-checks task status under a lock before switching to `processing`, so already-cancelled queued tasks are not sent to the provider.
- Miniapp generation status page now supports cancelling queued tasks, deleting terminal records, retrying cancelled tasks, and returning to history after deletion.
- Miniapp generation history now supports keyword search, date filters, status filters, result counts, reset filters, retry for failed/cancelled tasks, and delete/cancel-delete actions.
- Miniapp local demo fallback now supports cancel and delete for `demo-task-*` records.
- Admin dashboard now includes system-health readiness in the operations overview and links to the validation page.
- Admin validation page smoke checklist now includes system health, CSV export samples, and WeChat Pay payment/refund callback entry points.

Current verification status:

```text
Skipped per user direction: Docker, PHP/Laravel route loading, PHPUnit, WeChat DevTools, real COS/AI/WeChat Pay/ad callbacks, and full builds.
```

Known remaining gaps:

- Backend cancel/delete endpoints need server smoke tests with `pending`, `queued`, `processing`, `succeeded`, `failed`, and `cancelled` tasks.
- Diamond refund idempotency for cancel/delete needs live ledger verification on the server.
- Miniapp status/history cancel-delete interactions need WeChat DevTools visual and tap-flow validation.
- Admin dashboard health row and validation page need browser verification against a running backend.

## 2026-04-25 Integrated update: generation result actions

This pass used two native subagents plus main-process integration. It intentionally skipped Docker, PHP/Laravel runtime checks, full frontend builds, WeChat DevTools, and real third-party data per the current feature-first direction.

- Backend added `POST /api/generations/{generationTask}/actions` for authenticated miniapp users to record result-page actions on their own completed generation tasks.
- Result actions are persisted in `generation_result_actions` with task/user/image references, action, result index, channel, scene, client event id, sanitized metadata, IP, user agent, and timestamps.
- Accepted action values now align with the miniapp result page: `save`, `share`, `copy`, `copy_task`, `copy_prompt`, `preview`, and `regenerate`.
- Backend stores only whitelisted metadata fields: status, source, image count, preview index, prompt length, and image type id. Arbitrary client payloads are dropped before persistence and response formatting.
- Admin generation-task details now load `resultActions` and display a dedicated user action table with action, image index, channel, scene, time, and metadata.
- Miniapp generation result page now records preview, save, share, copy task info, copy prompt, and regenerate intents without blocking the user flow if analytics recording fails.
- Miniapp result page also shows result count, image index badges, save-in-progress state, saved count feedback, and quick action buttons.

Current verification status:

```text
Skipped per user direction: Docker, PHP/Laravel route loading, migrations, PHPUnit, full admin/miniapp builds, WeChat DevTools, real COS/AI/WeChat Pay/ad callbacks, and real data.
```

Known remaining gaps:

- The new migration and route still need server-side `php artisan migrate`, `php artisan route:list`, and authenticated smoke requests.
- Action recording should be tested with owner/non-owner users, completed/incomplete tasks, valid/invalid generated image IDs, and oversized/unsafe metadata.
- Admin user-action table still needs browser validation against a live backend response.
- Miniapp copy/share/save/preview flows still need WeChat DevTools validation, especially album permission and share callback behavior.

## 2026-04-25 Integrated update: user recharge order sync

This pass continued feature-first development and did not start Docker, run PHP/Laravel runtime checks, run full frontend builds, use WeChat DevTools, or call real WeChat Pay data.

- Backend added user-owned `GET /api/recharge/orders/{paymentOrder}` for a single recharge order detail.
- Backend added user-owned `POST /api/recharge/orders/{paymentOrder}/sync`; pending orders call the backend WeChat Pay query service and terminal orders return their current state.
- Miniapp order records now expose status filters for all, pending, paid, and refund-related orders.
- Miniapp pending orders now show a `同步状态` action that calls the backend sync endpoint, updates the local card, and displays the latest status notice.
- Miniapp order cards can expand inline to show prepay id, WeChat transaction id, refund status, refund reason, payment time, close time, refund times, and update time.
- Miniapp users can copy the order number from each card and jump from paid orders to recharge records.

Current verification status:

```text
Skipped per user direction: Docker, PHP/Laravel route loading, migrations, PHPUnit, full admin/miniapp builds, WeChat DevTools, real WeChat Pay/COS/AI/ad callbacks, and real data.
```

Known remaining gaps:

- The new recharge order detail/sync routes still need server-side route loading, auth smoke tests, and owner/non-owner checks.
- Real WeChat Pay query behavior still needs a merchant/sandbox environment with pending, paid, closed, and abnormal orders.
- Miniapp order filtering, inline expansion, copy order number, and sync button need WeChat DevTools validation.

## 2026-04-25 Integrated update: payment record navigation and reward/ledger visibility

This pass continued after a disconnected node and prioritized feature implementation. It used native subagents for non-overlapping admin and miniapp work. It did not start Docker, run PHP/Laravel runtime checks, run full frontend builds, use WeChat DevTools, or call real WeChat Pay/COS/AI/ad data.

- Miniapp recharge creation now carries the created order id into post-payment navigation, so success, pending, and failed payment paths can open `/pages/orders/index` with `fromPayment` and `orderId`.
- Miniapp order page now reads `orderId`, loads that specific order if it is not already in the list, expands it inline, and switches the status tab based on payment entry state.
- Miniapp recharge records now expose payment status tabs, pending-order sync, order-number copy, status-aware record details, and a direct jump to the expanded order page.
- Miniapp recharge-record normalization now keeps order number, status, paid/closed/refunded timestamps, and update time from the backend payment order contract.
- Miniapp ad reward page now shows today progress, remaining reward count, single reward amount, latest reward record, and a manual refresh action.
- Miniapp diamond ledger page now supports source filters, filtered empty states, and copyable source details for support troubleshooting.
- Admin user detail now shows reward source id/claimed time and diamond-ledger balance-before/source-id/remark fields in the existing operational drawer.
- Admin order detail now includes an associated user summary plus recharge/refund diamond ledgers linked by the order id, so support can inspect payment, refund, and wallet effects in one drawer.

Current verification status:

```text
Skipped per user direction: Docker, PHP/Laravel route loading, migrations, PHPUnit, full admin/miniapp builds, WeChat DevTools, real COS/AI/WeChat Pay/ad callbacks, and real data.
```

Known remaining gaps:

- Payment navigation needs WeChat DevTools validation for success, pending, cancelled, and failed payment callbacks.
- Recharge record pending-sync behavior needs live WeChat Pay query validation with backend-managed merchant credentials.
- Ad reward and diamond-ledger page interactions need DevTools tap-flow validation with real API pagination/order.
- Admin user and order detail visibility need browser verification against a live backend response.

## 2026-04-25 Integrated update: admin audit log detail closure

This pass continued feature-first development with native subagents. It did not start Docker, run PHP/Laravel runtime checks, run full frontend builds, or call real third-party data.

- Backend added protected `GET /admin/admin-operation-logs/{adminOperationLog}` for a single admin operation log detail.
- Admin operation log list responses are now normalized through the same contract as detail responses, exposing request method, path, user agent, input payload, payload summary, and admin identity summary derived from the existing audit payload.
- Admin operation log page now fetches latest detail before opening the drawer and shows audit summary, request context, input fields, input payload, and full payload separately.
- Route skeleton coverage was updated so the new admin operation-log detail endpoint is part of the expected protected route table.

Current verification status:

```text
Skipped per user direction: Docker, PHP/Laravel route loading, PHPUnit, full admin/miniapp builds, WeChat DevTools, real COS/AI/WeChat Pay/ad callbacks, and real data.
```

Known remaining gaps:

- Local PHP is unavailable, so the new route still needs `php artisan route:list`, route-model binding smoke, and authenticated API validation on a server runtime.
- Admin operation-log detail drawer needs browser validation with logs that include empty input, config changes, order actions, and generation-task actions.

## 2026-04-25 Backend update: reward rule execution profile

This pass stayed in the backend lane only. It did not touch admin frontend or miniapp frontend, and it skipped Docker, PHPUnit, full runtime route loading, real data, and third-party callbacks per user direction.

- Admin reward rule responses now share one formatter with snake_case and camelCase aliases for enabled state, reward diamonds, trigger conditions, claim limits, and timestamps.
- Miniapp now has protected read-only reward rule APIs: `GET /api/reward-rules`, `GET /api/reward-rules/profile`, and `GET /api/reward-rules/{type}` for `registration`, `invite`, `first_generation`, `first_recharge`, and `ad`.
- Miniapp reward rule output is public-safe: it excludes admin-only metadata and redacts sensitive-looking keys if they appear inside flexible rule condition/limit payloads.
- Ad reward profile now includes backend-derived rule text instead of an empty rules array.
- Invite info now builds rule text from the configured invite reward rule and daily limit.

Current verification status:

```text
Non-Docker static checks only. Skipped per user direction: Docker, PHPUnit, Laravel route loading, migrations, real data smoke tests, WeChat DevTools, and real COS/AI/WeChat Pay/ad callbacks.
```

Known remaining gaps:

- Server runtime still needs `php artisan route:list`, authenticated smoke requests for `/api/reward-rules`, and rule execution checks with configured rewards.
- Real registration, invite, first recharge, first generation, and ad reward settlement should be validated against the production-like database after migrations/seeders.

## 2026-04-25 Integrated update: configurable rewards and operations controls

This pass used three native subagents plus main-process integration. It continued the current feature-first direction and intentionally skipped Docker, PHP/Laravel runtime checks, admin/miniapp builds, WeChat DevTools, real backend data, and real third-party callbacks.

- Backend reward rules now have a public-safe miniapp read surface for `registration`, `invite`, `first_generation`, `first_recharge`, and `ad`.
- Backend reward-rule formatting now uses Chinese public labels and Chinese rule text for invite/ad/profile display, while keeping the protocol field names and sensitive-key redaction.
- Admin reward-rule configuration page now explains trigger-condition JSON, claim-limit JSON, business scenarios, and the backend idempotency/security boundary.
- Admin dashboard now surfaces reward-rule readiness and links operators to the reward-rule config page when required rules are missing or disabled.
- Miniapp create, profile, invite, ad reward, and recharge/balance pages now consume backend/admin-configurable copy, reward amounts, limits, error states, and empty states instead of hardcoded UI text.
- Admin users now support protected status updates through `PUT /admin/users/{user}/status`, with operation logging and a list-page enable/disable action.
- Admin generation tasks now support protected cancellation through `POST /admin/generation-tasks/{generationTask}/cancel`; pending/queued tasks reuse the existing cancel/refund path and write an operation log.

Current verification status:

```text
Skipped per user direction: Docker, PHP/Laravel route loading, PHPUnit, admin/miniapp builds, WeChat DevTools, real COS/AI/WeChat Pay/ad callbacks, and real data.
```

Known remaining gaps:

- Server runtime still needs `php artisan route:list` and authenticated smoke requests for reward-rule APIs, user status updates, and generation-task admin cancellation.
- Reward rule execution still needs live checks for registration, invite, first generation, first recharge, and ad reward idempotency and daily limits.
- Miniapp configured-copy display still needs WeChat DevTools visual/tap validation against real backend responses.
- Admin reward-rule readiness, user status modal, and task cancel action still need browser verification against a running backend.

## 2026-04-25 Backend update: admin batch operations

This backend-only pass stayed inside the backend lane and intentionally did not start Docker, run full tests, or use real backend data.

- Added protected `POST /admin/users/status/batch` for low-risk batch user status updates.
- Request payload: `ids: number[]`, `status: "active" | "disabled"`, optional `reason: string`.
- Response payload: `succeeded`, `failed`, and `summary`. Missing users are reported in `failed`; existing users report previous/next status and whether the status changed.
- The user batch-status operation writes one summary admin operation log with ids, target status, reason, and counts only. It does not include OpenID, UnionID, token, wallet, or other sensitive user fields.
- Added protected `POST /admin/generation-tasks/cancel/batch` for batch cancellation of `pending` or `queued` generation tasks.
- Request payload: `ids: number[]`, optional `reason: string`.
- Response payload: `succeeded`, `failed`, and `summary`. Missing tasks and tasks outside `pending`/`queued` are skipped into `failed`.
- Batch task cancellation reuses `GenerationService::cancel`, so it follows the same status transition and diamond refund idempotency path as the existing single-task cancel endpoint.
- Dangerous order-level batch refunds were intentionally not added.

Current verification status:

```text
Skipped per user direction: Docker, PHP/Laravel route loading, PHPUnit, real backend data, and real third-party callbacks.
```

Known remaining gaps:

- Server runtime still needs `php artisan route:list` and authenticated smoke requests for both batch endpoints.
- Batch task cancellation should be smoke-tested with mixed `pending`, `queued`, `processing`, `succeeded`, `failed`, `cancelled`, and missing task ids.
- Batch status update should be smoke-tested with active/disabled users, duplicate ids rejected by validation, and missing ids reported as failures.

## 2026-04-25 Integrated update: admin operations closed loop

This pass continued the feature-first direction and intentionally skipped Docker, PHP/Laravel runtime loading, PHPUnit, admin build/typecheck, browser checks, and real backend data. The goal was to close the management-side operator loop before server validation.

- Admin support now has `/support/troubleshooting` as a customer-service entry point for user ID, order number, generation task ID, source object, AI request ID, and operation target investigation.
- Operations pages now consume URL query filters on load, so support shortcuts can open filtered views instead of only navigating to empty list pages.
- Users list supports row selection plus batch enable/disable. The UI calls `POST /admin/users/status/batch` first and falls back to the existing single-user status endpoint if the batch endpoint is unavailable.
- Generation tasks list supports row selection plus batch cancellation for `pending` and `queued` tasks. The UI calls `POST /admin/generation-tasks/cancel/batch` first and falls back to existing single-task cancellation if needed.
- Orders, users, generation tasks, reward records, diamond ledgers, AI logs, and admin operation logs now expose more cross-page filter links for user IDs, order IDs/order numbers, task IDs, source IDs, request IDs, and operation targets.
- Reward-record and diamond-ledger filters now include `source_id`, and backend list/export endpoints honor it for precise source-object troubleshooting.
- User keyword filtering now also matches numeric user IDs, so links such as `/operations/users?keyword=10006` can locate a concrete user.

Current verification status:

```text
Static-only integration pass. Skipped per user direction: Docker, PHP/Laravel route loading, PHPUnit, admin build/typecheck, browser checks, real backend data, and third-party callbacks.
```

Known remaining gaps:

- Server runtime still needs authenticated smoke checks for support shortcut URLs, batch user status, batch task cancellation, source-id filters, and list/detail drawer jumps.
- Admin browser validation must confirm URL query filters populate forms and auto-load filtered results across all target operations pages.
- Batch UI fallback paths should be verified after the primary batch endpoints are either available or intentionally blocked.
