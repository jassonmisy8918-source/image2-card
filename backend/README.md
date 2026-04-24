# images2-pro Backend

Laravel 11 style API skeleton for the AI image generation WeChat mini program.

## Current Scope

- API routing for mini program endpoints under `/api/*`.
- API routing for admin endpoints under `/admin/*`.
- Eloquent models and migrations for users, categories, image types, uploads, generation tasks, generated images, diamond ledgers, payment orders, reward rules, provider configs, COS configs, WeChat configs, and logs.
- Service boundaries for WeChat login, catalog, COS storage, diamond accounting, generation jobs, AI provider calls, WeChat Pay, rewards, invites, admin auth, and configuration.
- Feature tests for route registration, category depth, secret masking, reward rules, and admin auth contract.

## Security Boundary

The backend owns all sensitive credentials:

- OpenAI-compatible provider API keys.
- Tencent Cloud COS SecretId and SecretKey.
- WeChat Pay merchant credentials and API v3 key.
- WeChat mini program app secret.

Frontend clients should only call backend APIs. They must not store AI keys, COS secrets, or payment secrets.

## Local Verification Without Host PHP

This workspace can use Docker when PHP is not installed on the host:

```bash
docker run --rm -v D:/images2-pro/backend:/app -w /app composer:2 composer install --no-interaction
docker run --rm -v D:/images2-pro/backend:/app -w /app php:8.3-cli php artisan test
```

Expected test result after the current skeleton work:

```text
OK (18 tests, 123 assertions)
```

## Next Backend Milestones

- Replace placeholder WeChat login with real `jscode2session` integration.
- Implement real COS upload and generated image persistence.
- Implement real OpenAI-compatible provider calls and AI call logging.
- Implement WeChat Pay API v3 order signing and callback verification.
- Add MySQL and Redis integration tests when infrastructure is available.
