# Architecture Notes

## Applications

- `backend` owns all credentials, payment signing, COS signing, AI provider calls, queue execution, balance mutation, and audit logs.
- `admin` is an internal management UI for configuration and operations.
- `miniapp` is a consumer UI for login, recharge, rewards, uploads, generation, and history.

## Admin Auth Contract

The admin client uses `/admin` as its API base URL. Auth requests are sent relative to that base:

- `POST /admin/login`
- `GET /admin/me`
- `POST /admin/logout`

`POST /admin/login` is public. All other `/admin/*` routes are protected by the `admin.auth` Bearer-token middleware. The backend stores only SHA-256 token hashes, returns the plain token once to the client, refreshes `last_used_at` on authenticated requests, and revokes the active token on logout.

The admin client stores the issued access token in `localStorage`, injects it as `Authorization: Bearer <token>`, verifies restored sessions through `/admin/me`, and calls `/admin/logout` from the layout sign-out action. Third-party provider keys, COS secrets, and WeChat Pay secrets are submitted only to backend config APIs and are not persisted in browser storage.

## Mini Program Auth Contract

`POST /api/wechat/login` is public and returns `token`, `accessToken`, and `sessionToken` aliases for the same Bearer token. The current local skeleton resolves a stable mock OpenID from the submitted WeChat code; production should replace that boundary with WeChat `jscode2session` while keeping token issuance server-side.

All user-owned mutation and account APIs are protected by `user.auth`, including uploads, generation tasks, balance/history, recharge orders, ad rewards, and invite info. User access tokens are stored server-side as hashes, and user-owned resources such as uploads and generation tasks must be checked against the authenticated user before use or display.

## Diamond Accounting

All diamond changes should go through a single ledger service. Business tables may cache current balances for query speed, but `diamond_ledgers` is the source of audit truth.

Required ledger scenarios:

- registration reward
- invitation reward
- ad reward
- first generation reward
- first recharge reward
- recharge order credit
- generation deduction
- generation refund
- manual admin adjustment

## Generation Task State

Suggested states:

- `pending`: task accepted and diamonds deducted
- `queued`: queue job dispatched
- `processing`: provider request in progress
- `succeeded`: generated images saved
- `failed`: terminal failure after refund
- `cancelled`: terminal cancellation after refund when needed

Provider failures, timeouts, invalid responses, and service exceptions must end in a refund path when a deduction was recorded.

## Category Depth

Categories support at most two levels. Enforce this in:

- backend validation
- admin form validation
- database constraints or service-level guard
