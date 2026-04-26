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

User-side lifecycle APIs:

- `GET /api/recharge/orders/{paymentOrder}`: user-owned only. Returns a single recharge order with package and non-sensitive payment/refund status fields.
- `POST /api/recharge/orders/{paymentOrder}/sync`: user-owned only. For `pending` orders, asks the backend WeChat Pay service to query the merchant API and apply the latest transaction state; terminal orders are returned as-is. The miniapp never receives merchant keys, signing material, or raw operational payloads.
- `POST /api/generations/{generationTask}/cancel`: user-owned only. Cancels `pending` or `queued` tasks, marks them `cancelled`, records the cancel reason in `failure_reason`, and refunds the deducted diamonds once.
- `POST /api/generations/{generationTask}/actions`: user-owned only and limited to completed tasks (`succeeded` or legacy `done`). Records result-page actions with `action` in `save`, `share`, `copy`, `copy_task`, `copy_prompt`, `preview`, or `regenerate`, plus optional `generated_image_id`/`generatedImageId`, `result_index`/`resultIndex`, `channel`, `scene`, `client_event_id`/`clientEventId`, and sanitized `metadata`. Metadata is whitelisted to safe analytics fields such as status, source, image count, result index, prompt length, and image type id. The response returns only whitelisted action fields and never echoes arbitrary payloads, provider responses, COS keys, AI keys, payment keys, or other secrets.
- `DELETE /api/generations/{generationTask}`: user-owned only. Soft-deletes terminal tasks from the user's history. If the task is still `pending` or `queued`, the backend cancels and refunds it before soft deletion. `processing` tasks cannot be deleted until they finish because the provider call may already be in flight.

The queue worker must re-check task status before changing a task to `processing`, so a task cancelled while still queued is not later sent to the provider.

## Category Depth

Categories support at most two levels. Enforce this in:

- backend validation
- admin form validation
- database constraints or service-level guard

When editing categories from the admin API, an existing category that already has children must remain a top-level category. Reparenting it under another category would create an implicit third level even if its stored `level` value is rewritten, so the backend rejects that update.

## Admin Catalog Contract

Admin catalog management is served by backend-owned `/admin` APIs behind `admin.auth`:

- `GET /admin/categories`, `POST /admin/categories`, and `PUT /admin/categories/{category}` return or mutate category rows with `parent_id`, `name`, `slug`, `cover_url`, `level`, `sort_order`, `is_enabled`, and child category data on list responses.
- `GET /admin/image-types`, `POST /admin/image-types`, and `PUT /admin/image-types/{imageType}` return or mutate image type rows with `category_id`, `name`, `slug`, `example_image_url`, `description`, `price_diamonds`, `prompt_template`, `output_params`, `sort_order`, `is_enabled`, and category summary data on list responses.
- `output_params` accepts a JSON object or array, either as a native JSON value or as a JSON-encoded string. JSON scalars are rejected so admin edits cannot persist unusable provider parameter shapes.

## Configuration Ownership

Runtime configuration is admin-managed and backend-owned. The mini program must never store or calculate provider secrets, COS signatures, payment signatures, AI keys, or WeChat AppSecret values.

Backend-owned sensitive configuration:

- Tencent COS SecretId, SecretKey, bucket, region, domain, object key generation, upload signing, and transfer logic.
- AI provider API key, base URL, model, timeout, token limits, and enabled state.
- WeChat mini program AppID/AppSecret and `jscode2session` exchange.
- WeChat Pay merchant configuration, private key, certificate serial number, API v3 key, notify URL, signature creation, and callback verification.
- WeChat rewarded-ad unit ID, reward diamonds, daily limit, and enabled state.

Admin owns the editable UI for these values. Sensitive fields may be submitted to backend config APIs, but must not be persisted in browser storage after submission.

The mini program consumes only non-sensitive runtime fields from backend APIs. For example, rewarded ads should call `/api/ad-rewards/profile` and use the returned ad unit ID, reward amount, daily quota, and enabled state instead of hardcoding ad config.

## Current Verification Boundary

As of 2026-04-24, the codebase has moved from skeleton toward feature-complete integration, but the latest broad backend/admin/miniapp changes have not been tested end-to-end. Treat current code as implementation-complete enough for review, not production-ready.

Before claiming release readiness, run:

- backend migrations and PHPUnit
- admin typecheck/build
- miniapp typecheck/build for WeChat
- COS upload with real configuration
- AI generation queue with real provider configuration
- WeChat login, payment, refund, callback verification, and rewarded-ad flows

## WeChat Pay Lifecycle

Payment orders now distinguish the local order status from WeChat-side transaction/refund state:

- `pending`: local recharge order created, JSAPI prepay returned or pending payment.
- `paid`: WeChat transaction is `SUCCESS`; diamonds have been credited once.
- `closed`: unpaid WeChat order was closed or queried as terminal unpaid.
- `refund_pending`: WeChat refund request was accepted but refund status is not yet `SUCCESS`.
- `refund_failed`: WeChat refund status is `ABNORMAL` or `CLOSED`; manual review is required.
- `refunded`: WeChat refund status is `SUCCESS`; diamonds have been reversed once.

Admin refund must call the WeChat Pay refund API first. Local diamond reversal happens only after a refund response or refund query confirms `SUCCESS`. This avoids deducting diamonds for a refund that WeChat has not completed.

Admin close is only valid for `pending` orders and calls the WeChat Pay close-order API. Admin query operations should be used to sync local state before manual intervention when payment or refund status is uncertain.

Platform certificate refresh is backend-owned. The admin UI can trigger a backend download from `/v3/certificates`; the backend decrypts the certificate with the API v3 key, stores it under `storage/app/wechat-pay/`, and updates `system_configs` so callback verification can use the latest certificate path.
