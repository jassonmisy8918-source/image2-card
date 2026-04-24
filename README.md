# AI Image Generator Mini Program

This repository contains three applications for an AI image generation WeChat mini program:

- `backend`: Laravel API service for auth, catalog, uploads, AI generation, diamonds, payments, rewards, and admin APIs.
- `admin`: React + Ant Design admin console.
- `miniapp`: uni-app + Vue 3 + TypeScript WeChat mini program.

## Security Boundary

The mini program and admin console must call the backend API only. Secrets stay server-side:

- OpenAI-compatible provider API keys
- Tencent Cloud COS SecretId/SecretKey
- WeChat Pay merchant certificates and API v3 key
- WeChat mini program app secret

Frontend forms may submit secret values to admin APIs, but must not persist them in browser storage.

## Core Flow

1. User signs in through WeChat login.
2. User browses category tree and image types.
3. User uploads a source image to the backend.
4. Backend transfers the upload to Tencent Cloud COS.
5. User starts an AI generation task for a selected image type.
6. Backend deducts diamonds and dispatches a Laravel queue job.
7. The queue worker calls the enabled OpenAI-compatible provider.
8. Generated output is stored in COS and linked to the task.
9. Failed, timed out, or exceptional tasks refund the diamond deduction.

## Development Notes

The first pass intentionally creates framework-style skeletons and service boundaries before vendor installation. Install the real toolchains inside each app when PHP/composer and Node dependencies are available.

See the Chinese handoff document for current progress, verification evidence, and the next development plan:

- [docs/HANDOFF.md](docs/HANDOFF.md)

Expected local commands after dependencies are installed:

```bash
cd backend && composer install && php artisan migrate
cd admin && npm install && npm run dev
cd miniapp && npm install && npm run dev:mp-weixin
```

## API Groups

- Mini program: `/api/wechat/*`, `/api/categories/*`, `/api/image-types/*`, `/api/uploads`, `/api/generations`, `/api/me/*`, `/api/recharge/*`, `/api/ad-rewards/*`, `/api/invite/*`
- Admin: `/admin/login`, `/admin/me`, `/admin/logout`, `/admin/categories`, `/admin/image-types`, `/admin/configs/*`, `/admin/reward-rules/*`, `/admin/orders`, `/admin/generation-tasks`, `/admin/reward-records`, `/admin/ai-call-logs`, `/admin/diamond-ledgers`, `/admin/users`
