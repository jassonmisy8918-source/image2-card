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
- Verify operation logs capture sensitive configuration changes without storing secret plaintext.
- Verify mock WeChat login cannot authenticate users when `APP_ENV` is not `local` or `testing`, even if `WECHAT_MINIAPP_MOCK_LOGIN` or the admin `allow_mock_login` setting is enabled.

## 3. Admin checks

- Run `npm install` if dependencies are missing.
- Run `npm run typecheck`.
- Run `npm run build`.
- Verify admin pages can configure COS, miniapp, payment, AI, ads, reward rules, and diamond packages without code changes.
- Verify order, refund, ledger, task, and operation-log pages expose enough detail for support troubleshooting.
- Verify the admin uses backend-backed exports for orders, reward records, diamond ledgers, operation logs, generation tasks, AI logs, users, and recharge packages. Do not add or rely on front-end-only fake exports.

## 4. Miniapp checks

- Run `npm install` if dependencies are missing.
- Run `npm run typecheck`.
- Run `npm run build:mp-weixin`.
- Import the generated WeChat mini-program package in WeChat DevTools.
- Verify all pages follow `ui-figma.md` and `ui-figma.json` tokens, spacing, Chinese copy, and purple visual system.
- Verify miniapp never exposes COS secret keys, WeChat Pay private keys, AI API keys, or admin-only configuration fields.

## 5. External integration checks

- WeChat login: real code-to-session flow succeeds, mock login is disabled in production, and `mock_*` or `test_*` codes cannot bypass `jscode2session`.
- WeChat Pay: create order, query order, close unpaid order, refund, query refund, payment notify, and refund notify are idempotent.
- COS: backend creates temporary upload credentials or server-side uploads, persists final object URLs, and rejects invalid object keys.
- AI: enabled providers use backend-managed credentials and produce generation records with failure reasons.
- Ads and rewards: admin-configured ad placements and reward rules are reflected in miniapp flows.
- Ledger: every diamond income and expense has a linked source record and clear balance snapshot.

## 6. Admin export/detail contract checks

Run this section after backend route loading and before claiming the admin operations pages are server-validated.

- Confirm the protected route table includes `GET /admin/orders/export`, `GET /admin/reward-records/export`, `GET /admin/diamond-ledgers/export`, `GET /admin/admin-operation-logs/export`, `GET /admin/generation-tasks/export`, `GET /admin/ai-call-logs/export`, `GET /admin/users/export`, and `GET /admin/recharge-packages/export`.
- Confirm the protected route table includes detail reads for `GET /admin/orders/{paymentOrder}`, `GET /admin/generation-tasks/{generationTask}`, `GET /admin/ai-call-logs/{aiCallLog}`, `GET /admin/users/{user}`, `GET /admin/recharge-packages/{rechargePackage}`, and `GET /admin/reward-rules/{type}`.
- Confirm related admin actions work only after auth: order sync, order close, order refund, refund query, generation-task retry/refund, user diamond adjustment, and WeChat Pay platform-certificate download.
- Seed or identify representative records before UI testing: pending/paid/refunded orders, reward records, diamond ledgers, operation logs, failed/succeeded generation tasks, and active/disabled users.
- Validate list endpoints first, then detail endpoints, then CSV exports. This isolates pagination/filter bugs before export bugs.
- For each CSV export, call the endpoint with the same filters used by its list page and inspect status code, `Content-Type`, `Content-Disposition`, filename, CSV headers, UTF-8/Excel readability, row count, and the 5000-row cap.
- For each detail endpoint, inspect null states, missing related records, masked sensitive fields, payment/refund notify payload aliases, and copy-JSON drawer data.
- After API checks pass, run admin browser smoke tests for order, generation-task, AI-log, user, recharge-package, reward-record, diamond-ledger, and operation-log detail drawers plus all implemented export buttons.

## 7. Recommended validation order

1. Environment files and secrets.
2. Backend dependencies, database, Redis, queue, migrations, seeders, route list, PHPUnit/static checks.
3. Admin auth smoke checks with one protected list request.
4. Admin list/detail/export contract checks.
5. Admin typecheck/build and browser smoke checks.
6. Miniapp typecheck/build and WeChat DevTools import.
7. External WeChat Pay, COS, AI, ad reward, and callback integration checks.
8. Release gate review and handoff update.

## 8. Release gate

- No hardcoded production credentials.
- No unresolved conflict markers.
- Backend, admin, and miniapp builds/checks pass on the server.
- Real WeChat Pay, COS, AI, and ad callback tests pass with sandbox or low-risk test accounts.
- `docs/HANDOFF.md` is updated with the exact verification evidence and remaining risks.
