# Images2 Pro 开发交接文档

更新时间：2026-04-24

本文用于换电脑后快速接上当前开发进度。仓库包含三端：

- `backend`：Laravel 11 API 服务
- `admin`：React + Ant Design 管理后台
- `miniapp`：uni-app + Vue 3 + TypeScript 微信小程序

## 当前总体进度

| 模块 | 完成度 | 状态 |
| --- | ---: | --- |
| 后端 Laravel API | 45% | 核心表、模型、路由、控制器、服务层骨架已建立；后台鉴权与小程序用户鉴权已落地；真实第三方接口未接 |
| 管理后台 React | 35% | 登录、路由守卫、配置页、分类/图片类型页、运营列表页骨架已建立；复杂列表筛选和详情页未完善 |
| 小程序 uni-app | 35% | 登录、首页、分类、图片类型、上传生成、任务状态、个人中心和记录页骨架已建立；真实微信能力和完整交互仍需接 |
| 文档/交接 | 80% | 架构说明、进度交接、运行命令和下一步计划已整理 |

总体项目仍处于“可运行骨架 + 关键鉴权/安全边界”的阶段，不是可上线版本。

## 已完成内容

### 1. 后端

已完成：

- Laravel 项目骨架、`composer.json`、`phpunit.xml`、Docker 下测试路径。
- 主要数据表迁移：
  - `users`
  - `categories`
  - `image_types`
  - `uploads`
  - `generation_tasks`
  - `generated_images`
  - `diamond_ledgers`
  - `payment_orders`
  - `recharge_packages`
  - `reward_rules`
  - `reward_records`
  - `invite_relations`
  - `ad_reward_records`
  - `system_configs`
  - `ai_provider_configs`
  - `cos_configs`
  - `wechat_pay_configs`
  - `wechat_ad_configs`
  - `ai_call_logs`
  - `admin_users`
  - `admin_operation_logs`
  - `admin_access_tokens`
  - `user_access_tokens`
- Eloquent 模型和主要关系。
- 小程序公开接口：
  - `POST /api/wechat/login`
  - `GET /api/categories/tree`
  - `GET /api/image-types`
  - `GET /api/image-types/{id}`
- 小程序鉴权接口：
  - 上传、生成、余额、流水、历史、充值、广告奖励、邀请信息等已放入 `user.auth`。
- 后台接口：
  - `POST /admin/login` 公开。
  - 其它 `/admin/*` 已放入 `admin.auth`。
- 后台 token：
  - 登录发放 Bearer token。
  - 服务端只保存 SHA-256 token hash。
  - `/admin/me` 校验当前 token。
  - `/admin/logout` 撤销当前 token。
- 小程序 token：
  - `POST /api/wechat/login` 返回 `token`、`accessToken`、`sessionToken` 三个兼容字段。
  - 服务端只保存 SHA-256 token hash。
  - 当前本地骨架用微信 code 生成稳定 mock openid，后续替换为真实 `jscode2session`。
- 配置安全：
  - AI Provider API Key 加密保存并在响应中隐藏。
  - COS SecretKey 加密保存并在响应中隐藏。
  - 微信支付 API v3 Key 加密保存并在响应中隐藏。
- 业务保护：
  - 分类最多两层，禁止第 3 层。
  - 图片类型必须绑定存在的分类。
  - 生成任务详情只能本人访问。
  - 生成时不能引用其他用户上传的图片。
  - 扣钻失败时生成任务事务回滚，不残留脏任务。
- Feature tests：
  - 路由注册。
  - 后台登录、me、logout、未鉴权 401。
  - 后台分类深度、配置加密、奖励规则持久化。
  - 小程序登录、受保护接口 401、余额接口鉴权、重复登录复用用户。
  - 生成任务归属、上传图归属、扣钻失败回滚。

### 2. 管理后台

已完成：

- Vite + React + TypeScript + Ant Design 基础工程。
- `/admin` API base URL。
- 登录页。
- token 缓存和 `Authorization: Bearer <token>` 注入。
- 受保护路由进入时调用 `/admin/me` 恢复/校验会话。
- 布局退出按钮调用 `/admin/logout`。
- 401 统一清理会话并跳转登录。
- 页面骨架：
  - Dashboard
  - 分类管理
  - 图片类型管理
  - AI Provider 配置
  - COS 配置
  - 微信支付配置
  - 微信广告配置
  - 奖励规则配置
  - 订单管理
  - 生成任务
  - 奖励记录
  - AI 调用日志
  - 钻石流水
  - 用户管理
- 配置页已经支持敏感字段提交后清空，不写入 `localStorage`。

### 3. 小程序

已完成：

- uni-app + Vue 3 + TypeScript 基础工程。
- Pinia auth/user store。
- 请求层自动读取登录 session 并注入 Bearer token。
- 上传接口通过 `uni.uploadFile` 注入 Bearer token。
- 页面骨架：
  - 登录页
  - 首页
  - 图片类型列表
  - 图片类型详情
  - 上传生成页
  - 生成状态页
  - 生成历史
  - 个人中心
  - 余额
  - 钻石流水
  - 订单记录
  - 充值记录
  - 广告奖励记录
  - 邀请奖励记录
- API 响应兼容 snake_case 和 camelCase。
- 登录响应类型已兼容后端 `user` 字段。

### 4. 项目规则

已建立项目级规则：

- `AGENTS.md`
- `.codex/skills/project-progress-report/SKILL.md`

每次任务结束必须用中文报告：

- `完成度`
- `已完成`
- `验证`
- `剩余风险`
- `下一步`

## 当前验证结果

最后一次验证结果：

```bash
docker run --rm -v "D:/images2-pro/backend:/app" -w /app php:8.3-cli php artisan test
```

结果：

```text
OK (18 tests, 123 assertions)
```

```bash
cd admin
npm run build
```

结果：通过。仅有 Vite chunk size warning。

```bash
cd miniapp
npm run typecheck
npm run build:mp-weixin
```

结果：通过。仅有 Sass `@import` 和 legacy JS API deprecation warning。

## 换电脑后启动步骤

### 1. 克隆仓库

```bash
git clone https://github.com/jassonmisy8918-source/image2-card.git
cd image2-card
```

仓库已经提交三端本地开发 `.env` 文件，里面只有本地默认值和空密钥占位。真实微信、COS、支付、AI Provider 密钥需要在新电脑或部署环境里再填写。

### 2. 后端依赖

如果新电脑没有 PHP 和 Composer，可以继续用 Docker：

```bash
docker run --rm -v "%cd%/backend:/app" -w /app composer:2 composer install --no-interaction
docker run --rm -v "%cd%/backend:/app" -w /app php:8.3-cli php artisan test
```

PowerShell 下如果 `%cd%` 不生效，使用绝对路径，例如：

```powershell
docker run --rm -v "D:/images2-pro/backend:/app" -w /app composer:2 composer install --no-interaction
docker run --rm -v "D:/images2-pro/backend:/app" -w /app php:8.3-cli php artisan test
```

### 3. 管理后台依赖

Node 建议使用 20 或 22：

```bash
cd admin
npm install
npm run dev
```

接口默认 base URL 是 `/admin`。如需指向本地 Laravel 服务，设置：

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000/admin
```

### 4. 小程序依赖

```bash
cd miniapp
npm install
npm run dev:mp-weixin
```

构建后用微信开发者工具导入：

```text
miniapp/dist/build/mp-weixin
```

## 重要安全边界

- 小程序不能保存 AI Key、COS Secret、微信支付密钥。
- 管理后台可以提交敏感配置，但不能把敏感配置保存到浏览器 storage。
- 后端必须拥有所有第三方密钥、签名、支付回调验签和 COS/AI 调用。
- 当前后台 access token 存在 `localStorage`，后续若要提高安全性，应改为 httpOnly cookie 或更短期 token 策略。

## 已知风险和警告

- 后台 token 存 `localStorage`，如果后台发生 XSS，token 可被脚本读取。
- 微信登录仍是 mock openid，需要接真实微信 `jscode2session`。
- COS 上传仍是占位返回，需要真实转存腾讯云 COS。
- AI Provider 调用仍是占位，需要真实 OpenAI-compatible 请求、超时、重试、日志和结果入库。
- 微信支付 API v3 下单和回调验签仍未实现。
- 激励视频广告服务端防重复、每日上限和奖励规则还需要完整实现。
- 邀请关系、邀请奖励、首充/首次生成奖励还只是服务边界，未完整业务闭环。
- 管理后台 build 有 chunk size warning，后续可用动态 import 拆路由。
- 小程序 Sass 有 `@import` deprecation warning，后续可切 `@use`。

## 下一步开发优先级

### P0：真实主链路

1. 接入微信 `jscode2session`
   - 使用 AppID/AppSecret 从服务端请求微信接口。
   - 保存 openid/unionid。
   - 处理微信接口失败和 code 失效。
   - 保持当前 `sessionToken` 返回结构不变。

2. 实现 COS 上传
   - 后端接收小程序上传文件。
   - 校验 MIME、大小和用户身份。
   - 上传到腾讯云 COS。
   - 写入 `uploads` 表。
   - 返回 upload id、url、cos_key。

3. 实现 AI 生成任务队列
   - 生成任务创建时扣钻。
   - Laravel Queue 处理任务。
   - 调用启用的 AI Provider。
   - 写 `ai_call_logs`。
   - 输出图片转存 COS。
   - 写 `generated_images`。
   - 失败、超时、异常自动退款。

4. 实现微信支付 API v3
   - 充值套餐管理。
   - 统一下单。
   - 签名。
   - 支付回调验签。
   - 支付成功入账钻石并写流水。

### P1：奖励和增长闭环

1. 激励视频广告奖励
   - 校验 reward_token 防重复。
   - 每日上限。
   - 后台配置奖励数量和启用状态。
   - 写 `ad_reward_records`、`reward_records`、`diamond_ledgers`。

2. 邀请关系和奖励
   - 注册时绑定 inviter。
   - 防重复绑定。
   - 邀请奖励规则。
   - 邀请统计页面。

3. 首次生成、首次充值、注册赠送
   - 基于 `reward_rules` 做统一规则判断。
   - 支持开关、数量、条件、领取限制。

### P2：后台运营能力

1. 列表页完善筛选、分页、详情。
2. 操作日志写入 `admin_operation_logs`。
3. 生成任务重试/退款操作。
4. 用户钻石人工调整。
5. 配置修改审计。

### P3：体验和发布准备

1. 小程序页面接真实数据和 loading/error/empty 状态。
2. 管理后台路由懒加载，处理 chunk warning。
3. 补 Docker Compose：MySQL 8、Redis、Laravel Queue。
4. 补 `.env.example`。
5. 部署文档和队列 worker 文档。

## 推荐下一次开工任务

下一次建议直接做：

```text
实现后端 COS 上传闭环：配置读取、文件校验、上传腾讯云 COS、写 uploads 表、返回小程序可用的 upload id/url，并补测试。
```

原因：

- 小程序生成必须先有真实上传图。
- AI 生成结果也需要复用 COS 存储能力。
- COS 完成后，再接 AI Provider 会更顺。
