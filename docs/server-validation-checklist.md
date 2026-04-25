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

## 3. Admin checks

- Run `npm install` if dependencies are missing.
- Run `npm run typecheck`.
- Run `npm run build`.
- Verify admin pages can configure COS, miniapp, payment, AI, ads, reward rules, and diamond packages without code changes.
- Verify order, refund, ledger, task, and operation-log pages expose enough detail for support troubleshooting.

## 4. Miniapp checks

- Run `npm install` if dependencies are missing.
- Run `npm run typecheck`.
- Run `npm run build:mp-weixin`.
- Import the generated WeChat mini-program package in WeChat DevTools.
- Verify all pages follow `ui-figma.md` and `ui-figma.json` tokens, spacing, Chinese copy, and purple visual system.
- Verify miniapp never exposes COS secret keys, WeChat Pay private keys, AI API keys, or admin-only configuration fields.

## 5. External integration checks

- WeChat login: real code-to-session flow succeeds and mock login is disabled.
- WeChat Pay: create order, query order, close unpaid order, refund, query refund, payment notify, and refund notify are idempotent.
- COS: backend creates temporary upload credentials or server-side uploads, persists final object URLs, and rejects invalid object keys.
- AI: enabled providers use backend-managed credentials and produce generation records with failure reasons.
- Ads and rewards: admin-configured ad placements and reward rules are reflected in miniapp flows.
- Ledger: every diamond income and expense has a linked source record and clear balance snapshot.

## 6. Release gate

- No hardcoded production credentials.
- No unresolved conflict markers.
- Backend, admin, and miniapp builds/checks pass on the server.
- Real WeChat Pay, COS, AI, and ad callback tests pass with sandbox or low-risk test accounts.
- `docs/HANDOFF.md` is updated with the exact verification evidence and remaining risks.
