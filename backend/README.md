# images2-pro Backend

Laravel 11 API service for the AI image generation WeChat mini program.

## Current Scope

- API routing for mini program endpoints under `/api/*`, including WeChat login, catalog, uploads, generation, wallet, recharge, ad rewards, and invites.
- API routing for admin endpoints under `/admin/*`, including auth, catalog, runtime configuration, reward rules, orders, exports, ledgers, users, and operation logs.
- Eloquent models and migrations for users, categories, image types, uploads, generation tasks, generated images, diamond ledgers, payment orders, reward rules, provider configs, COS configs, WeChat configs, and logs.
- Service boundaries for real WeChat `jscode2session` login, catalog, COS storage, diamond accounting, generation jobs, AI provider calls, WeChat Pay, rewards, invites, admin auth, and configuration.
- Feature tests for route registration, root health, miniapp auth, category depth, secret masking, reward rules, admin auth contract, upload, generation, and COS job behavior.

## Security Boundary

The backend owns all sensitive credentials:

- OpenAI-compatible provider API keys.
- Tencent Cloud COS SecretId and SecretKey.
- WeChat Pay merchant credentials and API v3 key.
- WeChat mini program app secret.

Frontend clients should only call backend APIs. They must not store AI keys, COS secrets, or payment secrets.

Mock WeChat login is guarded for local development and PHPUnit only. Even if an admin or environment setting enables mock login, production-like environments must use the real WeChat `jscode2session` path.

## API Snapshot

- Root health: `GET /` returns service status, environment, health URL, and API group hints; `GET /up` is the framework health probe.
- Miniapp public: `POST /api/wechat/login`, `GET /api/miniapp/config`, `GET /api/categories/tree`, `GET /api/image-types`, `GET /api/image-types/{imageType}`.
- Miniapp protected: `POST /api/uploads`, `POST /api/generations`, `GET /api/generations/{generationTask}`, `POST /api/generations/{generationTask}/retry`, `/api/me/*`, `/api/recharge/*`, `/api/ad-rewards/*`, `GET /api/invite/info`.
- WeChat Pay callbacks: `POST /api/wechat-pay/notify`, `POST /api/wechat-pay/refund-notify`.
- Admin config: `/admin/configs/ai-provider`, `/admin/configs/cos`, `/admin/configs/wechat-miniapp`, `/admin/configs/wechat-pay`, `/admin/configs/wechat-ad`, `/admin/configs/miniapp`, `/admin/reward-rules/{type}`.
- Admin operations: orders, recharge packages, generation tasks, reward records, AI call logs, admin operation logs, diamond ledgers, and users, with list/detail/export/action routes registered in `routes/api.php`.

## Local Verification

When PHP is available on the host or validation server:

```bash
composer install --no-interaction
php artisan test
```

## Next Backend Milestones

- Run PHP syntax checks, migrations, route loading, and PHPUnit in the server environment.
- Validate real WeChat login with mock login disabled.
- Validate real COS upload and generated image persistence.
- Validate real OpenAI-compatible provider calls and AI call logging.
- Validate WeChat Pay API v3 order signing, notify/refund notify verification, query, close, and refund flows.
- Add MySQL and Redis integration tests when infrastructure is available.
