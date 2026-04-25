<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\PaymentOrder;
use App\Models\RechargePackage;
use App\Models\SystemConfig;
use App\Models\User;
use App\Models\WechatPayConfig;
use App\Support\ApiContract;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class WechatPayService
{
    private const API_BASE = 'https://api.mch.weixin.qq.com';
    private const WECHAT_PAY_GROUP = 'wechat_pay';
    private const WECHAT_PAY_PLATFORM_KEY = 'platform_certificate';

    public function __construct(
        private readonly DiamondService $diamonds,
        private readonly RewardService $rewards,
        private readonly ConfigService $configService,
    ) {
    }

    public function createRechargeOrder(User $user, RechargePackage $package): PaymentOrder
    {
        return PaymentOrder::query()->create([
            'user_id' => $user->id,
            'recharge_package_id' => $package->id,
            'order_no' => $this->generateOrderNo(),
            'amount_cents' => $package->price_cents,
            'diamonds' => $package->diamonds + $package->bonus_diamonds,
            'status' => 'pending',
        ]);
    }

    public function createRechargePayment(User $user, RechargePackage $package): array
    {
        if (! $package->is_enabled) {
            throw new RuntimeException('Recharge package is disabled.');
        }

        $order = $this->createRechargeOrder($user, $package);
        $runtime = $this->resolveRuntimeConfig();
        $prepay = $this->requestJsapiPrepay($runtime, $order, $user, $package);
        $payment = $this->buildMiniappPaymentSign($runtime, (string) $prepay['prepay_id']);

        $order->forceFill([
            'prepay_payload' => [
                'prepay_id' => $prepay['prepay_id'],
                'payment' => $payment,
            ],
        ])->save();

        return [
            'order' => ApiContract::paymentOrder($order->refresh()->load('rechargePackage')),
            'payment' => $payment,
            'payment_params' => $payment,
            'pay_params' => $payment,
            'paymentParams' => $payment,
            'payParams' => $payment,
        ];
    }

    public function handleNotify(string $body, array $headers): array
    {
        return $this->handlePaymentNotify($body, $headers);
    }

    public function handlePaymentNotify(string $body, array $headers): array
    {
        $runtime = $this->resolveRuntimeConfig();
        $notification = $this->decodeNotifyResource($runtime, $body, $headers, 'payment');
        $payload = $notification['payload'];
        $transaction = $notification['resource'];
        $orderNo = (string) ($transaction['out_trade_no'] ?? '');
        if ($orderNo === '') {
            throw new RuntimeException('Wechat Pay notify missing out_trade_no.');
        }

        $order = PaymentOrder::query()->where('order_no', $orderNo)->first();
        if ($order === null) {
            throw new RuntimeException('Payment order not found.');
        }

        if (($transaction['trade_state'] ?? 'SUCCESS') !== 'SUCCESS') {
            throw new RuntimeException('Wechat Pay notify trade state is not SUCCESS.');
        }

        return [
            'order' => $this->markOrderPaid($order, $transaction, $payload)->toArray(),
            'transaction' => $transaction,
        ];
    }

    public function handleRefundNotify(string $body, array $headers): array
    {
        $runtime = $this->resolveRuntimeConfig();
        $notification = $this->decodeNotifyResource($runtime, $body, $headers, 'refund');
        $payload = $notification['payload'];
        $refund = $notification['resource'];
        $refundNo = (string) ($refund['out_refund_no'] ?? '');
        $orderNo = (string) ($refund['out_trade_no'] ?? '');

        if ($refundNo === '') {
            throw new RuntimeException('Wechat Pay refund notify missing out_refund_no.');
        }

        $order = $this->findRefundNotifyOrder($refundNo, $orderNo);
        if ($order === null) {
            throw new RuntimeException('Payment order for refund notify not found.');
        }

        $order = $this->persistRefundState(
            $order,
            $refundNo,
            $order->refund_reason ?? 'Wechat refund notify.',
            $refund,
            $this->refundNotifyPayloadContext($payload, $refund),
        );

        if ($this->isSuccessfulRefundPayload($refund)) {
            $order = $this->applySuccessfulRefund($order, $refund, $order->refund_reason ?? 'Wechat refund notify.');
        }

        return [
            'order' => $order->toArray(),
            'refund' => $refund,
        ];
    }

    public function recordNotifyFailure(string $type, string $body, array $headers, Throwable $exception): array
    {
        $type = $type === 'refund' ? 'refund' : 'payment';
        $context = [
            'notify_type' => $type,
            'error' => $exception->getMessage(),
            'failed_at' => now()->toIso8601String(),
        ];

        try {
            $runtime = $this->resolveRuntimeConfig();
            $notification = $this->decodeNotifyResource($runtime, $body, $headers, $type);
        } catch (Throwable $diagnosticException) {
            $context['diagnostic_error'] = $diagnosticException->getMessage();

            return $context;
        }

        $payload = $notification['payload'];
        $resource = $notification['resource'];
        $orderNo = (string) ($resource['out_trade_no'] ?? '');
        $refundNo = (string) ($resource['out_refund_no'] ?? '');
        $order = $type === 'refund'
            ? $this->findRefundNotifyOrder($refundNo, $orderNo)
            : PaymentOrder::query()->where('order_no', $orderNo)->first();

        $context = array_merge($context, [
            'order_no' => $orderNo !== '' ? $orderNo : null,
            'refund_no' => $refundNo !== '' ? $refundNo : null,
            'notification' => $payload,
            'resource' => $resource,
        ]);

        if ($order instanceof PaymentOrder) {
            $context['payment_order_id'] = (int) $order->id;

            try {
                $this->rememberOrderPayloadFailure(
                    $order,
                    $type === 'refund' ? 'refund_payload' : 'notify_payload',
                    $type . '_notify',
                    $exception,
                    $context,
                );
            } catch (Throwable $recordException) {
                $context['failure_record_error'] = $recordException->getMessage();
            }
        }

        return $context;
    }

    public function verifyNotify(array $payload, array $headers): bool
    {
        return $payload !== [] && $headers !== [];
    }

    public function markOrderPaid(PaymentOrder $order, array $transaction = [], array $notifyPayload = []): PaymentOrder
    {
        return DB::transaction(function () use ($order, $transaction, $notifyPayload): PaymentOrder {
            $order = PaymentOrder::query()->lockForUpdate()->findOrFail($order->id);

            if ($order->status === 'paid') {
                return $order;
            }

            if (in_array($order->status, ['refund_pending', 'refunded'], true)) {
                throw new RuntimeException('Refunded payment orders cannot be marked as paid.');
            }

            $amount = $transaction['amount']['total'] ?? null;
            if ($amount !== null && (int) $amount !== (int) $order->amount_cents) {
                throw new RuntimeException('Wechat Pay notify amount mismatch.');
            }

            $order->forceFill([
                'wechat_transaction_id' => is_string($transaction['transaction_id'] ?? null)
                    ? $transaction['transaction_id']
                    : $order->wechat_transaction_id,
                'status' => 'paid',
                'query_payload' => $transaction === [] ? $order->query_payload : $transaction,
                'notify_payload' => $notifyPayload === [] ? $transaction : $notifyPayload,
                'paid_at' => now(),
            ])->save();

            $order->loadMissing('user');
            $this->diamonds->credit($order->user, (int) $order->diamonds, 'recharge_order', (int) $order->id);
            $this->rewards->grantByRule($order->user->refresh(), 'first_recharge', [
                'source_type' => 'payment_order',
                'source_id' => (int) $order->id,
            ]);

            return $order->refresh();
        });
    }

    public function syncOrderStatus(PaymentOrder $order): PaymentOrder
    {
        $runtime = $this->resolveRuntimeConfig();
        $path = '/v3/pay/transactions/out-trade-no/' . rawurlencode((string) $order->order_no);
        try {
            $transaction = $this->requestWechatPay($runtime, 'GET', $path, [], [
                'mchid' => $runtime['mch_id'],
            ]);
        } catch (Throwable $exception) {
            $this->rememberOrderPayloadFailure($order, 'query_payload', 'sync_wechat_status', $exception);

            throw $exception;
        }

        return $this->applyTransactionState($order, $transaction);
    }

    public function closeOrder(PaymentOrder $order, string $reason = 'Admin close.'): PaymentOrder
    {
        $order = PaymentOrder::query()->findOrFail($order->id);

        if ($order->status === 'closed') {
            return $order;
        }

        if ($order->status !== 'pending') {
            throw new RuntimeException('Only pending payment orders can be closed.');
        }

        $runtime = $this->resolveRuntimeConfig();
        $path = '/v3/pay/transactions/out-trade-no/' . rawurlencode((string) $order->order_no) . '/close';
        try {
            $response = $this->requestWechatPay($runtime, 'POST', $path, [
                'mchid' => $runtime['mch_id'],
            ]);
        } catch (Throwable $exception) {
            $this->rememberOrderPayloadFailure($order, 'close_payload', 'close_wechat_order', $exception, [
                'reason' => $reason,
            ]);

            throw $exception;
        }

        return DB::transaction(function () use ($order, $reason, $response): PaymentOrder {
            $order = PaymentOrder::query()->lockForUpdate()->findOrFail($order->id);

            if ($order->status !== 'pending') {
                return $order;
            }

            $order->forceFill([
                'status' => 'closed',
                'closed_at' => now(),
                'close_payload' => [
                    'reason' => $reason,
                    'wechat_response' => $response,
                ],
            ])->save();

            return $order->refresh();
        });
    }

    public function refundOrder(PaymentOrder $order, string $reason = 'Admin refund.'): PaymentOrder
    {
        $order = PaymentOrder::query()->with('user')->findOrFail($order->id);

        if ($order->status === 'refunded') {
            return $order;
        }

        if ($order->status === 'refund_pending') {
            return $this->queryRefundOrder($order);
        }

        if ($order->status !== 'paid') {
            throw new RuntimeException('Only paid payment orders can be refunded. Close unpaid orders instead.');
        }

        if ($order->user->diamond_balance < $order->diamonds) {
            throw new RuntimeException('User diamond balance is lower than this order diamonds; refund would leave unreversed diamonds.');
        }

        $runtime = $this->resolveRuntimeConfig();
        $refundNo = $this->resolveRefundNo($order);
        $payload = [
            'out_trade_no' => (string) $order->order_no,
            'out_refund_no' => $refundNo,
            'reason' => mb_substr($reason, 0, 80),
            'notify_url' => $this->resolveRefundNotifyUrl($runtime),
            'amount' => [
                'refund' => (int) $order->amount_cents,
                'total' => (int) $order->amount_cents,
                'currency' => 'CNY',
            ],
        ];

        if (is_string($order->wechat_transaction_id) && $order->wechat_transaction_id !== '') {
            unset($payload['out_trade_no']);
            $payload['transaction_id'] = $order->wechat_transaction_id;
        }

        $existingRefundPayload = is_array($order->refund_payload) ? $order->refund_payload : [];
        $order->forceFill([
            'refund_no' => $refundNo,
            'refund_reason' => $reason,
            'refund_requested_at' => $order->refund_requested_at ?? now(),
            'refund_payload' => array_merge($existingRefundPayload, [
                'request' => $payload,
                'request_attempt_count' => (int) ($existingRefundPayload['request_attempt_count'] ?? 0) + 1,
                'requested_at' => now()->toIso8601String(),
            ]),
        ])->save();

        try {
            $refund = $this->requestWechatPay($runtime, 'POST', '/v3/refund/domestic/refunds', $payload);
        } catch (Throwable $exception) {
            $this->rememberOrderPayloadFailure($order, 'refund_payload', 'refund_wechat_order', $exception, [
                'refund_no' => $refundNo,
                'reason' => $reason,
            ]);

            throw $exception;
        }

        $order = $this->persistRefundState($order, $refundNo, $reason, $refund);
        if ($this->isSuccessfulRefundPayload($refund)) {
            return $this->applySuccessfulRefund($order, $refund, $reason);
        }

        return $order;
    }

    public function queryRefundOrder(PaymentOrder $order): PaymentOrder
    {
        $order = PaymentOrder::query()->findOrFail($order->id);
        $refundNo = $this->resolveRefundNo($order, false);
        $runtime = $this->resolveRuntimeConfig();
        try {
            $refund = $this->requestWechatPay(
                $runtime,
                'GET',
                '/v3/refund/domestic/refunds/' . rawurlencode($refundNo),
            );
        } catch (Throwable $exception) {
            $this->rememberOrderPayloadFailure($order, 'refund_payload', 'query_wechat_refund', $exception, [
                'refund_no' => $refundNo,
            ]);

            throw $exception;
        }

        $order = $this->persistRefundState($order, $refundNo, $order->refund_reason ?? 'Refund query.', $refund);
        if ($this->isSuccessfulRefundPayload($refund)) {
            return $this->applySuccessfulRefund($order, $refund, $order->refund_reason ?? 'Refund success.');
        }

        return $order;
    }

    public function downloadPlatformCertificate(): array
    {
        $runtime = $this->resolveRuntimeConfig();
        $payload = $this->requestWechatPay($runtime, 'GET', '/v3/certificates');
        $certificates = is_array($payload['data'] ?? null) ? $payload['data'] : [];

        if ($certificates === []) {
            throw new RuntimeException('Wechat Pay certificates response is empty.');
        }

        usort($certificates, static fn (array $left, array $right): int => strcmp(
            (string) ($right['expire_time'] ?? ''),
            (string) ($left['expire_time'] ?? ''),
        ));

        $saved = [];
        foreach ($certificates as $certificate) {
            $serialNo = (string) ($certificate['serial_no'] ?? '');
            $encrypted = $certificate['encrypt_certificate'] ?? null;
            if ($serialNo === '' || ! is_array($encrypted)) {
                continue;
            }

            $pem = $this->decryptAes256Gcm($runtime['api_v3_key'], $encrypted);
            $path = storage_path('app/wechat-pay/platform_cert_' . $serialNo . '.pem');
            $directory = dirname($path);
            if (! is_dir($directory) && ! mkdir($directory, 0750, true) && ! is_dir($directory)) {
                throw new RuntimeException('Failed to create Wechat Pay certificate directory.');
            }

            if (file_put_contents($path, $pem) === false) {
                throw new RuntimeException('Failed to write Wechat Pay platform certificate.');
            }

            $saved[] = [
                'serial_no' => $serialNo,
                'effective_time' => $certificate['effective_time'] ?? null,
                'expire_time' => $certificate['expire_time'] ?? null,
                'path' => $path,
            ];
        }

        if ($saved === []) {
            throw new RuntimeException('No Wechat Pay platform certificate could be decrypted.');
        }

        $primary = $saved[0];
        SystemConfig::query()->updateOrCreate(
            [
                'config_group' => self::WECHAT_PAY_GROUP,
                'key' => self::WECHAT_PAY_PLATFORM_KEY,
            ],
            [
                'value' => [
                    'platform_certificate_path' => $primary['path'],
                    'platform_certificate_serial_no' => $primary['serial_no'],
                    'downloaded_at' => now()->toIso8601String(),
                    'certificates' => $saved,
                ],
                'remark' => 'Wechat Pay platform certificate downloaded from /v3/certificates.',
            ],
        );

        return [
            'platform_certificate_path' => $primary['path'],
            'platform_certificate_serial_no' => $primary['serial_no'],
            'certificates' => $saved,
        ];
    }

    private function requestJsapiPrepay(array $runtime, PaymentOrder $order, User $user, RechargePackage $package): array
    {
        if (! is_string($user->openid) || $user->openid === '') {
            throw new RuntimeException('Wechat Pay requires user openid.');
        }

        $payload = [
            'appid' => $runtime['app_id'],
            'mchid' => $runtime['mch_id'],
            'description' => mb_substr($package->name, 0, 127),
            'out_trade_no' => $order->order_no,
            'notify_url' => $runtime['notify_url'],
            'amount' => [
                'total' => (int) $order->amount_cents,
                'currency' => 'CNY',
            ],
            'payer' => [
                'openid' => $user->openid,
            ],
        ];

        $prepay = $this->requestWechatPay($runtime, 'POST', '/v3/pay/transactions/jsapi', $payload);
        if (! is_string($prepay['prepay_id'] ?? null) || $prepay['prepay_id'] === '') {
            throw new RuntimeException('Wechat Pay prepay response missing prepay_id.');
        }

        return $prepay;
    }

    private function requestWechatPay(
        array $runtime,
        string $method,
        string $path,
        array $payload = [],
        array $query = [],
    ): array {
        $method = strtoupper($method);
        $queryString = $query === [] ? '' : http_build_query($query, '', '&', PHP_QUERY_RFC3986);
        $pathWithQuery = $queryString === '' ? $path : $path . '?' . $queryString;
        $body = in_array($method, ['POST', 'PUT', 'PATCH'], true)
            ? json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)
            : '';

        if (! is_string($body)) {
            throw new RuntimeException('Failed to encode Wechat Pay request payload.');
        }

        $response = null;
        $maxAttempts = $this->wechatPayRequestAttempts($method);
        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            $pending = Http::acceptJson()->withHeaders([
                'Authorization' => $this->buildWechatPayAuthorization($runtime, $method, $pathWithQuery, $body),
            ]);

            try {
                $response = match ($method) {
                    'GET' => $pending->get(self::API_BASE . $path, $query),
                    'POST' => $pending
                        ->withHeaders(['Content-Type' => 'application/json'])
                        ->withBody($body, 'application/json')
                        ->post(self::API_BASE . $path),
                    default => throw new RuntimeException('Unsupported Wechat Pay request method: ' . $method),
                };
            } catch (Throwable $exception) {
                if ($attempt >= $maxAttempts) {
                    throw $exception;
                }

                usleep(200_000 * $attempt);
                continue;
            }

            if (! $this->shouldRetryWechatPayResponse($response->status()) || $attempt >= $maxAttempts) {
                break;
            }

            usleep(200_000 * $attempt);
        }

        if ($response === null) {
            throw new RuntimeException('Wechat Pay request did not return a response.');
        }

        if ($response->failed()) {
            throw new RuntimeException('Wechat Pay ' . $method . ' ' . $path . ' failed: ' . $response->body());
        }

        if ($response->status() === 204 || trim($response->body()) === '') {
            return ['status_code' => $response->status()];
        }

        $data = $response->json();
        if (! is_array($data)) {
            throw new RuntimeException('Wechat Pay response is invalid JSON.');
        }

        return $data;
    }

    private function applyTransactionState(PaymentOrder $order, array $transaction): PaymentOrder
    {
        $tradeState = (string) ($transaction['trade_state'] ?? '');

        if ($tradeState === 'SUCCESS') {
            return $this->markOrderPaid($order, $transaction, [
                'source' => 'manual_query',
                'transaction' => $transaction,
            ]);
        }

        return DB::transaction(function () use ($order, $transaction, $tradeState): PaymentOrder {
            $order = PaymentOrder::query()->lockForUpdate()->findOrFail($order->id);
            $status = $order->status;
            $closedStates = ['CLOSED', 'REVOKED', 'PAYERROR'];

            if ($order->status === 'pending' && in_array($tradeState, $closedStates, true)) {
                $status = 'closed';
            }

            $order->forceFill([
                'status' => $status,
                'query_payload' => $transaction,
                'closed_at' => $status === 'closed' ? ($order->closed_at ?? now()) : $order->closed_at,
            ])->save();

            return $order->refresh();
        });
    }

    private function persistRefundState(
        PaymentOrder $order,
        string $refundNo,
        string $reason,
        array $refund,
        array $payloadContext = [],
    ): PaymentOrder {
        return DB::transaction(function () use ($order, $refundNo, $reason, $refund, $payloadContext): PaymentOrder {
            $order = PaymentOrder::query()->lockForUpdate()->findOrFail($order->id);
            $payload = is_array($order->refund_payload) ? $order->refund_payload : [];
            $wechatStatus = $this->refundPayloadStatus($refund);
            $localStatus = match ($wechatStatus) {
                'SUCCESS' => $order->status,
                'ABNORMAL', 'CLOSED' => 'refund_failed',
                default => 'refund_pending',
            };

            $order->forceFill([
                'status' => $localStatus,
                'refund_no' => $refundNo,
                'wechat_refund_id' => is_string($refund['refund_id'] ?? null) ? $refund['refund_id'] : $order->wechat_refund_id,
                'refund_status' => $wechatStatus,
                'refund_reason' => $reason,
                'refund_payload' => array_merge($payload, ['latest_response' => $refund], $payloadContext),
                'refund_requested_at' => $order->refund_requested_at ?? now(),
            ])->save();

            return $order->refresh();
        });
    }

    private function rememberOrderPayloadFailure(
        PaymentOrder $order,
        string $payloadColumn,
        string $operation,
        Throwable $exception,
        array $context = [],
    ): void {
        DB::transaction(static function () use ($order, $payloadColumn, $operation, $exception, $context): void {
            $lockedOrder = PaymentOrder::query()->lockForUpdate()->find($order->id);
            if ($lockedOrder === null) {
                return;
            }

            $payload = is_array($lockedOrder->{$payloadColumn}) ? $lockedOrder->{$payloadColumn} : [];
            $failure = is_array($payload['latest_failure'] ?? null) ? $payload['latest_failure'] : [];
            $payload['latest_failure'] = array_merge($context, [
                'operation' => $operation,
                'error' => $exception->getMessage(),
                'attempt_count' => (int) ($failure['attempt_count'] ?? 0) + 1,
                'failed_at' => now()->toIso8601String(),
            ]);

            $lockedOrder->forceFill([$payloadColumn => $payload])->save();
        });
    }

    private function applySuccessfulRefund(PaymentOrder $order, array $refund, string $reason): PaymentOrder
    {
        return DB::transaction(function () use ($order, $refund, $reason): PaymentOrder {
            $order = PaymentOrder::query()->with('user')->lockForUpdate()->findOrFail($order->id);

            if ($order->status === 'refunded') {
                return $order;
            }

            if (! in_array($order->status, ['paid', 'refund_pending'], true)) {
                throw new RuntimeException('Only paid or refund-pending payment orders can be completed as refunded.');
            }

            if ($order->user->diamond_balance < $order->diamonds) {
                throw new RuntimeException('Wechat refund succeeded but user diamond balance is insufficient for automatic reversal.');
            }

            $this->diamonds->debit($order->user, (int) $order->diamonds, 'recharge_refund', (int) $order->id, $reason);
            $order->forceFill([
                'status' => 'refunded',
                'refund_status' => 'SUCCESS',
                'wechat_refund_id' => is_string($refund['refund_id'] ?? null) ? $refund['refund_id'] : $order->wechat_refund_id,
                'refund_payload' => array_merge(is_array($order->refund_payload) ? $order->refund_payload : [], [
                    'success_response' => $refund,
                ]),
                'refunded_at' => now(),
            ])->save();

            return $order->refresh();
        });
    }

    /**
     * @return array{payload: array<string, mixed>, resource: array<string, mixed>}
     */
    private function decodeNotifyResource(array $runtime, string $body, array $headers, string $type): array
    {
        if (! $this->verifyNotifySignature($runtime, $body, $headers)) {
            throw new RuntimeException('Wechat Pay ' . $type . ' notify signature verification failed.');
        }

        $payload = json_decode($body, true);
        if (! is_array($payload)) {
            throw new RuntimeException('Wechat Pay ' . $type . ' notify payload is invalid JSON.');
        }

        return [
            'payload' => $payload,
            'resource' => $this->decryptNotifyResource($runtime, $payload['resource'] ?? null),
        ];
    }

    private function findRefundNotifyOrder(string $refundNo, string $orderNo): ?PaymentOrder
    {
        if ($refundNo === '' && $orderNo === '') {
            return null;
        }

        return PaymentOrder::query()
            ->where(static function ($query) use ($refundNo, $orderNo): void {
                if ($refundNo !== '') {
                    $query->where('refund_no', $refundNo);
                }

                if ($orderNo !== '') {
                    if ($refundNo !== '') {
                        $query->orWhere('order_no', $orderNo);
                    } else {
                        $query->where('order_no', $orderNo);
                    }
                }
            })
            ->latest('id')
            ->first();
    }

    private function refundNotifyPayloadContext(array $payload, array $refund): array
    {
        return [
            'latest_notify' => [
                'payload' => $payload,
                'resource' => $refund,
                'status' => $this->refundPayloadStatus($refund),
                'received_at' => now()->toIso8601String(),
            ],
        ];
    }

    private function refundPayloadStatus(array $refund): string
    {
        return (string) ($refund['status'] ?? $refund['refund_status'] ?? 'PROCESSING');
    }

    private function isSuccessfulRefundPayload(array $refund): bool
    {
        return $this->refundPayloadStatus($refund) === 'SUCCESS';
    }

    private function resolveRefundNotifyUrl(array $runtime): string
    {
        $configured = (string) config('services.wechat.pay.refund_notify_url', '');
        if ($configured !== '') {
            return $configured;
        }

        $notifyUrl = rtrim((string) $runtime['notify_url'], '/');
        if (str_ends_with($notifyUrl, '/notify')) {
            return substr($notifyUrl, 0, -strlen('/notify')) . '/refund-notify';
        }

        return $notifyUrl . '/refund-notify';
    }

    private function resolveRefundNo(PaymentOrder $order, bool $createIfMissing = true): string
    {
        if (is_string($order->refund_no) && $order->refund_no !== '') {
            return $order->refund_no;
        }

        $payload = is_array($order->refund_payload) ? $order->refund_payload : [];
        if (is_string($payload['out_refund_no'] ?? null) && $payload['out_refund_no'] !== '') {
            return $payload['out_refund_no'];
        }

        if (is_array($payload['request'] ?? null)
            && is_string($payload['request']['out_refund_no'] ?? null)
            && $payload['request']['out_refund_no'] !== ''
        ) {
            return $payload['request']['out_refund_no'];
        }

        if (! $createIfMissing) {
            throw new RuntimeException('Payment order has no refund number to query.');
        }

        do {
            $refundNo = 'RF' . now()->format('YmdHis') . random_int(100000, 999999);
        } while (PaymentOrder::query()->where('refund_no', $refundNo)->exists());

        return $refundNo;
    }

    private function wechatPayRequestAttempts(string $method): int
    {
        return in_array($method, ['GET', 'POST'], true) ? 2 : 1;
    }

    private function shouldRetryWechatPayResponse(int $status): bool
    {
        return $status === 429 || $status >= 500;
    }

    private function buildWechatPayAuthorization(array $runtime, string $method, string $pathWithQuery, string $body): string
    {
        $timestamp = (string) time();
        $nonce = Str::random(32);
        $message = strtoupper($method) . "\n" . $pathWithQuery . "\n" . $timestamp . "\n" . $nonce . "\n" . $body . "\n";
        $signature = $this->signWithMerchantPrivateKey($runtime, $message);

        return sprintf(
            'WECHATPAY2-SHA256-RSA2048 mchid="%s",nonce_str="%s",signature="%s",timestamp="%s",serial_no="%s"',
            $runtime['mch_id'],
            $nonce,
            $signature,
            $timestamp,
            $runtime['certificate_serial_no'],
        );
    }

    private function buildMiniappPaymentSign(array $runtime, string $prepayId): array
    {
        $timeStamp = (string) time();
        $nonceStr = Str::random(32);
        $package = 'prepay_id=' . $prepayId;
        $message = $runtime['app_id'] . "\n" . $timeStamp . "\n" . $nonceStr . "\n" . $package . "\n";

        return [
            'appId' => $runtime['app_id'],
            'timeStamp' => $timeStamp,
            'nonceStr' => $nonceStr,
            'package' => $package,
            'signType' => 'RSA',
            'paySign' => $this->signWithMerchantPrivateKey($runtime, $message),
        ];
    }

    private function signWithMerchantPrivateKey(array $runtime, string $message): string
    {
        $privateKey = $this->loadMerchantPrivateKey($runtime['private_key_path']);
        $signature = '';
        $signed = openssl_sign($message, $signature, $privateKey, OPENSSL_ALGO_SHA256);

        if ($signed !== true) {
            throw new RuntimeException('Failed to sign Wechat Pay message with merchant private key.');
        }

        return base64_encode($signature);
    }

    private function verifyNotifySignature(array $runtime, string $body, array $headers): bool
    {
        $timestamp = $this->headerValue($headers, 'Wechatpay-Timestamp');
        $nonce = $this->headerValue($headers, 'Wechatpay-Nonce');
        $signature = $this->headerValue($headers, 'Wechatpay-Signature');

        if ($timestamp === '' || $nonce === '' || $signature === '') {
            return false;
        }

        if (abs(time() - (int) $timestamp) > 300) {
            return false;
        }

        $certificate = $this->loadWechatPayPlatformCertificate($runtime['platform_certificate_path']);
        $decodedSignature = base64_decode($signature, true);
        if ($decodedSignature === false) {
            return false;
        }

        $message = $timestamp . "\n" . $nonce . "\n" . $body . "\n";

        return openssl_verify($message, $decodedSignature, $certificate, OPENSSL_ALGO_SHA256) === 1;
    }

    private function decryptNotifyResource(array $runtime, mixed $resource): array
    {
        if (! is_array($resource)) {
            throw new RuntimeException('Wechat Pay notify resource is missing.');
        }

        $payload = json_decode($this->decryptAes256Gcm($runtime['api_v3_key'], $resource), true);
        if (! is_array($payload)) {
            throw new RuntimeException('Decrypted Wechat Pay notify resource is invalid JSON.');
        }

        return $payload;
    }

    private function decryptAes256Gcm(string $key, array $resource): string
    {
        $ciphertext = base64_decode((string) ($resource['ciphertext'] ?? ''), true);
        if ($ciphertext === false || strlen($ciphertext) <= 16) {
            throw new RuntimeException('Wechat Pay ciphertext is invalid.');
        }

        $tag = substr($ciphertext, -16);
        $encrypted = substr($ciphertext, 0, -16);
        $plain = openssl_decrypt(
            $encrypted,
            'aes-256-gcm',
            $key,
            OPENSSL_RAW_DATA,
            (string) ($resource['nonce'] ?? ''),
            $tag,
            (string) ($resource['associated_data'] ?? ''),
        );

        if (! is_string($plain) || $plain === '') {
            throw new RuntimeException('Failed to decrypt Wechat Pay AES-GCM resource.');
        }

        return $plain;
    }

    /**
     * @return array{
     *     mch_id: string,
     *     app_id: string,
     *     api_v3_key: string,
     *     certificate_serial_no: string,
     *     private_key_path: string,
     *     platform_certificate_path: string,
     *     notify_url: string
     * }
     */
    private function resolveRuntimeConfig(): array
    {
        $config = WechatPayConfig::query()->where('is_enabled', true)->latest('id')->first();

        if ($config !== null) {
            if (empty($config->api_v3_key_encrypted)) {
                throw new RuntimeException('Wechat Pay API v3 key is not configured.');
            }

            $runtime = [
                'mch_id' => (string) $config->mch_id,
                'app_id' => (string) $config->app_id,
                'api_v3_key' => Crypt::decryptString((string) $config->api_v3_key_encrypted),
                'certificate_serial_no' => (string) $config->certificate_serial_no,
                'private_key_path' => (string) $config->private_key_path,
                'platform_certificate_path' => $this->configService->wechatPayPlatformCertificatePath(),
                'notify_url' => (string) $config->notify_url,
            ];

            foreach (['mch_id', 'app_id', 'api_v3_key', 'certificate_serial_no', 'private_key_path', 'notify_url'] as $key) {
                if ($runtime[$key] === '') {
                    throw new RuntimeException('Wechat Pay config is incomplete: ' . $key);
                }
            }

            return $runtime;
        }

        $fallback = [
            'mch_id' => (string) config('services.wechat.pay.mch_id', ''),
            'app_id' => (string) config('services.wechat.pay.appid', ''),
            'api_v3_key' => (string) config('services.wechat.pay.api_v3_key', ''),
            'certificate_serial_no' => (string) config('services.wechat.pay.serial_no', ''),
            'private_key_path' => (string) config('services.wechat.pay.private_key', ''),
            'platform_certificate_path' => (string) config('services.wechat.pay.platform_certificate_path', ''),
            'notify_url' => (string) config('services.wechat.pay.notify_url', ''),
        ];

        foreach (['mch_id', 'app_id', 'api_v3_key', 'certificate_serial_no', 'private_key_path', 'notify_url'] as $key) {
            if ($fallback[$key] === '') {
                throw new RuntimeException('Wechat Pay config is missing or disabled.');
            }
        }

        return $fallback;
    }

    private function loadMerchantPrivateKey(string $pathOrPem): string
    {
        return $this->loadPemValue($pathOrPem, 'merchant private key');
    }

    private function loadWechatPayPlatformCertificate(string $pathOrPem): string
    {
        if ($pathOrPem === '') {
            throw new RuntimeException('Wechat Pay platform certificate is not configured.');
        }

        return $this->loadPemValue($pathOrPem, 'platform certificate');
    }

    private function loadPemValue(string $pathOrPem, string $label): string
    {
        $value = str_replace('\n', "\n", trim($pathOrPem));

        if (str_contains($value, '-----BEGIN ')) {
            return $value;
        }

        foreach ([$value, base_path($value), storage_path($value)] as $path) {
            if ($path !== '' && is_file($path)) {
                $contents = file_get_contents($path);
                if (is_string($contents) && $contents !== '') {
                    return $contents;
                }
            }
        }

        throw new RuntimeException('Wechat Pay ' . $label . ' could not be loaded.');
    }

    private function headerValue(array $headers, string $name): string
    {
        foreach ($headers as $key => $value) {
            if (strtolower((string) $key) !== strtolower($name)) {
                continue;
            }

            if (is_array($value)) {
                return (string) ($value[0] ?? '');
            }

            return (string) $value;
        }

        return '';
    }

    private function generateOrderNo(): string
    {
        do {
            $orderNo = 'R' . now()->format('YmdHis') . random_int(100000, 999999);
        } while (PaymentOrder::query()->where('order_no', $orderNo)->exists());

        return $orderNo;
    }
}
