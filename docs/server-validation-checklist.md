# Server Validation Checklist

Use this checklist when the project is moved to a server or a machine that can
run Docker, PHP, Node, WeChat callbacks, COS, and AI provider credentials. The
current laptop development pass intentionally focuses on feature completion and
skips real integration testing.

## 1. Environment files

- Copy `backend/.env.example` to `backend/.env` and fill WeChat miniapp, WeChat Pay, COS, AI provider, database, Redis, queue, and admin JWT values.
- Copy `admin/.env.example` to `admin/.env` and point `VITE_API_BASE_URL` to the deployed admin API prefix.
- Copy `miniapp/.env.example` to `miniapp/.env` and point `VITE_API_BASE_URL` to the public backend API origin.
- Keep Tencent COS secret keys, WeChat Pay private keys, AI API keys, and JWT secrets server-side only. Do not place them in miniapp code.

## 2. Backend checks

- Start MySQL and Redis.
- Run backend dependency install if needed.
- Run migrations and seeders.
- Run PHP static checks or PHPUnit after the runtime is available.
- Verify admin-configurable values are used for COS, WeChat miniapp, WeChat Pay, AI providers, ad rewards, and diamond packages.
- Call `GET /admin/system/health` after admin login and confirm it reports database, queue, storage writability, and third-party configuration readiness without returning secret plaintext or encrypted secret columns.
- Verify operation logs capture sensitive configuration changes without storing secret plaintext.
- Verify mock WeChat login cannot authenticate users when `APP_ENV` is not `local` or `testing`, even if `WECHAT_MINIAPP_MOCK_LOGIN` or the admin `allow_mock_login` setting is enabled.
- Verify `GET /api/reward-rules`, `GET /api/reward-rules/profile`, and `GET /api/reward-rules/{type}` require user auth, return only public-safe reward-rule data, and use Chinese labels/copy.

## 3. Admin checks

- Run `npm install` if dependencies are missing.
- Run `npm run typecheck`.
- Run `npm run build`.
- Open the admin `服务器验证` page (`/validation/server`) after login and use it as the operator-facing checklist for command order, smoke endpoints, browser checks, and handoff notes.
- Open the admin `客服排障` page (`/support/troubleshooting`) and verify user ID, order number, generation task ID, source object, AI request ID, and operation target shortcuts jump to the expected filtered operations pages.
- Verify the target operations pages initialize filters from URL query parameters and auto-load filtered results after support shortcuts are clicked.
- From `运营总览`, use each configuration row's next-step button to jump to COS, AI, WeChat miniapp, miniapp runtime, ad, payment, or server validation pages; after every save, return to `服务器验证` and refresh `/admin/system/health`.
- In every sensitive configuration page, confirm the warning banner is present: the page is only the admin write surface, final readiness requires server validation, and operation logs must record the action without secret plaintext.
- Verify admin pages can configure COS, miniapp, payment, AI, ads, reward rules, and diamond packages without code changes.
- Verify order, refund, ledger, task, and operation-log pages expose enough detail for support troubleshooting.
- Verify user status updates through `PUT /admin/users/{user}/status` write operation logs and immediately prevent disabled users from authenticating through miniapp APIs.
- Verify batch user status updates through `POST /admin/users/status/batch` report `succeeded`, `failed`, and `summary`, write one summary operation log, and never expose OpenID/UnionID/token/wallet-sensitive data in the operation-log payload.
- Verify generation-task cancellation through `POST /admin/generation-tasks/{generationTask}/cancel` only accepts pending/queued tasks, refunds diamonds once, and writes an operation log.
- Verify batch generation-task cancellation through `POST /admin/generation-tasks/cancel/batch` only accepts pending/queued tasks, reports non-cancellable/missing IDs in `failed`, refunds diamonds once, and writes one summary operation log.
- Verify reward-record and diamond-ledger list/export filters support `source_type` plus `source_id` for precise customer-service troubleshooting.
- Verify the admin uses backend-backed exports for orders, reward records, diamond ledgers, operation logs, generation tasks, AI logs, users, and recharge packages. Do not add or rely on front-end-only fake exports.

## 4. Miniapp checks

- Run `npm install` if dependencies are missing.
- Run `npm run typecheck`.
- Run `npm run build:mp-weixin`.
- Import the generated WeChat mini-program package in WeChat DevTools.
- Verify all pages follow `ui-figma.md` and `ui-figma.json` tokens, spacing, Chinese copy, and purple visual system.
- Verify miniapp never exposes COS secret keys, WeChat Pay private keys, AI API keys, or admin-only configuration fields.
- Verify create, profile, invite, ad reward, and recharge/balance pages render backend/admin-configured reward amounts, limit text, loading states, error states, and empty states without hardcoded English copy.

## 5. External integration checks

- WeChat login: real code-to-session flow succeeds, mock login is disabled in production, and `mock_*` or `test_*` codes cannot bypass `jscode2session`.
- WeChat Pay: create order, query order, close unpaid order, refund, query refund, payment notify, and refund notify are idempotent.
- COS: backend creates temporary upload credentials or server-side uploads, persists final object URLs, and rejects invalid object keys.
- AI: enabled providers use backend-managed credentials and produce generation records with failure reasons.
- Ads and rewards: admin-configured ad placements and reward rules are reflected in miniapp flows.
- Reward rules: registration, invite, first generation, first recharge, and ad rewards respect configured enabled state, diamond amount, once-per-user behavior, source-id idempotency, and any daily limit set in `claim_limits`.
- Ledger: every diamond income and expense has a linked source record and clear balance snapshot.
- Generation result actions: authenticated users can record `save`, `share`, `copy`, `copy_task`, `copy_prompt`, `preview`, and `regenerate` only for their own completed generation tasks through `POST /api/generations/{generationTask}/actions`; other users' tasks return not found, incomplete tasks fail validation, invalid generated image IDs are rejected, unsafe metadata is dropped, and responses do not expose keys or raw provider payloads.
- Recharge order user sync: authenticated users can read and sync only their own recharge orders through `GET /api/recharge/orders/{paymentOrder}` and `POST /api/recharge/orders/{paymentOrder}/sync`; other users' orders return not found, pending orders can query WeChat Pay status through backend-managed credentials, and responses do not expose prepay/query/notify/close/refund operational payloads.
- Payment navigation: after recharge order creation, miniapp success/pending/failed payment paths should carry `orderId` to the order page, auto-expand that order, and keep recharge records able to sync pending status or jump back to the same order.

## 6. Admin export/detail contract checks

Run this section after backend route loading and before claiming the admin operations pages are server-validated.

- Confirm the protected route table includes `GET /admin/orders/export`, `GET /admin/reward-records/export`, `GET /admin/diamond-ledgers/export`, `GET /admin/admin-operation-logs/export`, `GET /admin/generation-tasks/export`, `GET /admin/ai-call-logs/export`, `GET /admin/users/export`, and `GET /admin/recharge-packages/export`.
- Confirm the protected route table includes detail reads for `GET /admin/orders/{paymentOrder}`, `GET /admin/generation-tasks/{generationTask}`, `GET /admin/ai-call-logs/{aiCallLog}`, `GET /admin/admin-operation-logs/{adminOperationLog}`, `GET /admin/users/{user}`, `GET /admin/recharge-packages/{rechargePackage}`, and `GET /admin/reward-rules/{type}`.
- Confirm related admin actions work only after auth: order sync, order close, order refund, refund query, generation-task retry/cancel/refund, user status update, user diamond adjustment, and WeChat Pay platform-certificate download.
- Seed or identify representative records before UI testing: pending/paid/refunded orders, reward records, diamond ledgers, operation logs, failed/succeeded generation tasks, and active/disabled users.
- Validate list endpoints first, then detail endpoints, then CSV exports. This isolates pagination/filter bugs before export bugs.
- For each CSV export, call the endpoint with the same filters used by its list page and inspect status code, `Content-Type`, `Content-Disposition`, filename, CSV headers, UTF-8/Excel readability, row count, and the 5000-row cap.
- For each detail endpoint, inspect null states, missing related records, masked sensitive fields, payment/refund notify payload aliases, and copy-JSON drawer data.
- For order detail, confirm the associated user summary and recharge/refund diamond ledgers appear after payment, close, refund, sync, and refund-query actions.
- For user detail, confirm invitation, reward, and diamond-ledger summaries show source ids, claimed times, balance snapshots, and remarks.
- For admin operation-log detail, confirm method, path, user agent, admin summary, input field summary, input payload, and full payload render without leaking secret plaintext.
- After API checks pass, run admin browser smoke tests for order, generation-task, AI-log, user, recharge-package, reward-record, diamond-ledger, and operation-log detail drawers plus all implemented export buttons.

## 7. Recommended validation order

1. Environment files and secrets.
2. Backend dependencies, database, Redis, queue, migrations, seeders, route list, PHPUnit/static checks.
3. Admin auth smoke checks with one protected list request.
4. Admin system health/config self-check.
5. Admin list/detail/export contract checks.
6. Admin typecheck/build and browser smoke checks.
7. Miniapp typecheck/build and WeChat DevTools import.
8. External WeChat Pay, COS, AI, ad reward, and callback integration checks.
9. Release gate review and handoff update.

## 8. Release gate

- No hardcoded production credentials.
- No unresolved conflict markers.
- Backend, admin, and miniapp builds/checks pass on the server.
- Real WeChat Pay, COS, AI, and ad callback tests pass with sandbox or low-risk test accounts.
- `docs/HANDOFF.md` is updated with the exact verification evidence and remaining risks.
