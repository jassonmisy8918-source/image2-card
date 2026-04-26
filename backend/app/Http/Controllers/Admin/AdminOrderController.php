<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DiamondLedger;
use App\Models\PaymentOrder;
use App\Models\RechargePackage;
use App\Services\AdminOperationLogService;
use App\Services\WechatPayService;
use App\Support\ApiContract;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Illuminate\Validation\ValidationException;
use Throwable;

class AdminOrderController extends Controller
{
    public function index(Request $request): array
    {
        $query = PaymentOrder::query()->with('rechargePackage');
        $this->applyListFilters($query, $request, ['order_no', 'wechat_transaction_id']);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (PaymentOrder $order): array => $this->formatOrder($order))
            ->toArray());
    }

    public function export(Request $request): StreamedResponse
    {
        $query = PaymentOrder::query()->with('rechargePackage');
        $this->applyListFilters($query, $request, ['order_no', 'wechat_transaction_id']);

        $rows = $query
            ->latest()
            ->limit(5000)
            ->get()
            ->map(function (PaymentOrder $order): array {
                $data = $this->formatOrder($order);

                return [
                    'id' => $data['id'] ?? '',
                    'order_no' => $data['order_no'] ?? '',
                    'user_id' => $data['user_id'] ?? '',
                    'package_name' => $data['package_name'] ?? '',
                    'amount_cents' => $data['amount_cents'] ?? '',
                    'diamonds' => $data['diamonds'] ?? '',
                    'status' => $data['status'] ?? '',
                    'transaction_id' => $data['transaction_id'] ?? '',
                    'refund_no' => $data['refund_no'] ?? '',
                    'refund_status' => $data['refund_status'] ?? '',
                    'created_at' => $data['created_at'] ?? '',
                    'paid_at' => $data['paid_at'] ?? '',
                    'refunded_at' => $data['refunded_at'] ?? '',
                ];
            });

        return $this->csvDownload('orders-' . now()->format('YmdHis') . '.csv', [
            'ID',
            '订单号',
            '用户ID',
            '套餐',
            '金额(分)',
            '钻石',
            '状态',
            '微信交易号',
            '退款单号',
            '退款状态',
            '创建时间',
            '支付时间',
            '退款时间',
        ], $rows);
    }

    public function show(PaymentOrder $paymentOrder): array
    {
        return $this->success(['order' => $this->formatOrderDetail($paymentOrder->load(['rechargePackage', 'user']))]);
    }

    public function refund(
        PaymentOrder $paymentOrder,
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): array {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $order = $pay->refundOrder($paymentOrder, $data['reason'] ?? 'Admin refund.');
        } catch (Throwable $exception) {
            $this->recordPaymentOperationFailure($log, $request, 'orders.refund', $paymentOrder, $exception, [
                'reason' => $data['reason'] ?? null,
            ]);

            throw $exception;
        }

        $log->record($request, 'orders.refund', 'payment_order', (int) $order->id, [
            'outcome' => 'succeeded',
            'reason' => $data['reason'] ?? null,
            'status' => $order->status,
            'refund_no' => $order->refund_no,
            'refund_status' => $order->refund_status,
        ]);

        return $this->success(['order' => $this->formatOrderDetail($order->load(['rechargePackage', 'user']))]);
    }

    public function sync(
        PaymentOrder $paymentOrder,
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): array {
        try {
            $order = $pay->syncOrderStatus($paymentOrder);
        } catch (Throwable $exception) {
            $this->recordPaymentOperationFailure($log, $request, 'orders.sync_wechat_status', $paymentOrder, $exception);

            throw $exception;
        }

        $log->record($request, 'orders.sync_wechat_status', 'payment_order', (int) $order->id, [
            'outcome' => 'succeeded',
            'status' => $order->status,
        ]);

        return $this->success(['order' => $this->formatOrderDetail($order->load(['rechargePackage', 'user']))]);
    }

    public function close(
        PaymentOrder $paymentOrder,
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): array {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $order = $pay->closeOrder($paymentOrder, $data['reason'] ?? 'Admin close.');
        } catch (Throwable $exception) {
            $this->recordPaymentOperationFailure($log, $request, 'orders.close_wechat_order', $paymentOrder, $exception, [
                'reason' => $data['reason'] ?? null,
            ]);

            throw $exception;
        }

        $log->record($request, 'orders.close_wechat_order', 'payment_order', (int) $order->id, [
            'outcome' => 'succeeded',
            'reason' => $data['reason'] ?? null,
            'status' => $order->status,
        ]);

        return $this->success(['order' => $this->formatOrderDetail($order->load(['rechargePackage', 'user']))]);
    }

    public function queryRefund(
        PaymentOrder $paymentOrder,
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): array {
        try {
            $order = $pay->queryRefundOrder($paymentOrder);
        } catch (Throwable $exception) {
            $this->recordPaymentOperationFailure($log, $request, 'orders.query_wechat_refund', $paymentOrder, $exception);

            throw $exception;
        }

        $log->record($request, 'orders.query_wechat_refund', 'payment_order', (int) $order->id, [
            'outcome' => 'succeeded',
            'status' => $order->status,
            'refund_no' => $order->refund_no,
            'refund_status' => $order->refund_status,
        ]);

        return $this->success(['order' => $this->formatOrderDetail($order->load(['rechargePackage', 'user']))]);
    }

    public function packages(Request $request): array
    {
        $query = RechargePackage::query();
        $this->applyPackageFilters($query, $request);

        return $this->success($query
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate($this->perPage($request))
            ->through(fn (RechargePackage $package): array => $this->formatPackage($package))
            ->toArray());
    }

    public function showPackage(RechargePackage $rechargePackage): array
    {
        return $this->success(['package' => $this->formatPackage($rechargePackage)]);
    }

    public function exportPackages(Request $request): StreamedResponse
    {
        $query = RechargePackage::query();
        $this->applyPackageFilters($query, $request);

        $rows = $query
            ->orderBy('sort_order')
            ->orderBy('id')
            ->limit(5000)
            ->get()
            ->map(function (RechargePackage $package): array {
                $data = $this->formatPackage($package);

                return [
                    'id' => $data['id'] ?? '',
                    'name' => $data['name'] ?? '',
                    'diamonds' => $data['diamonds'] ?? '',
                    'bonus_diamonds' => $data['bonus_diamonds'] ?? '',
                    'total_diamonds' => $data['total_diamonds'] ?? '',
                    'price_cents' => $data['price_cents'] ?? '',
                    'amount_cents' => $data['amount_cents'] ?? '',
                    'description' => $data['description'] ?? '',
                    'badge_text' => $data['badge_text'] ?? '',
                    'sort_order' => $data['sort_order'] ?? '',
                    'is_enabled' => $data['is_enabled'] ?? '',
                    'created_at' => $data['created_at'] ?? '',
                    'updated_at' => $data['updated_at'] ?? '',
                ];
            });

        return $this->csvDownload('recharge-packages-' . now()->format('YmdHis') . '.csv', [
            'ID',
            'Name',
            'Diamonds',
            'Bonus Diamonds',
            'Total Diamonds',
            'Price Cents',
            'Amount Cents',
            'Description',
            'Badge Text',
            'Sort Order',
            'Is Enabled',
            'Created At',
            'Updated At',
        ], $rows);
    }

    public function storePackage(Request $request, AdminOperationLogService $log): array
    {
        $package = RechargePackage::query()->create($this->validatePackage($request));
        $log->record($request, 'recharge_packages.create', 'recharge_package', (int) $package->id, $package->toArray());

        return $this->success(['package' => $this->formatPackage($package)]);
    }

    public function updatePackage(RechargePackage $rechargePackage, Request $request, AdminOperationLogService $log): array
    {
        $rechargePackage->update($this->validatePackage($request));
        $log->record($request, 'recharge_packages.update', 'recharge_package', (int) $rechargePackage->id, $rechargePackage->refresh()->toArray());

        return $this->success(['package' => $this->formatPackage($rechargePackage)]);
    }

    private function validatePackage(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'diamonds' => ['required', 'integer', 'min:1'],
            'bonus_diamonds' => ['nullable', 'integer', 'min:0'],
            'price_cents' => ['nullable', 'integer', 'min:1'],
            'amount_cents' => ['nullable', 'integer', 'min:1'],
            'description' => ['nullable', 'string', 'max:255'],
            'badge_text' => ['nullable', 'string', 'max:32'],
            'sort_order' => ['nullable', 'integer'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        $priceCents = $data['price_cents'] ?? $data['amount_cents'] ?? null;
        if ($priceCents === null) {
            throw ValidationException::withMessages([
                'amount_cents' => 'The amount cents field is required.',
            ]);
        }

        return [
            'name' => $data['name'],
            'diamonds' => (int) $data['diamonds'],
            'bonus_diamonds' => (int) ($data['bonus_diamonds'] ?? 0),
            'price_cents' => (int) $priceCents,
            'description' => $data['description'] ?? null,
            'badge_text' => $data['badge_text'] ?? null,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_enabled' => (bool) ($data['is_enabled'] ?? true),
        ];
    }

    private function formatOrder(PaymentOrder $order): array
    {
        return ApiContract::paymentOrder($order, includeOperationalPayloads: true);
    }

    private function formatOrderDetail(PaymentOrder $order): array
    {
        $data = $this->formatOrder($order);
        $user = $order->relationLoaded('user') ? $order->user : null;
        $userData = $user ? [
            'id' => $user->id,
            'nickname' => $user->nickname,
            'openid' => $user->getAttribute('openid'),
            'invite_code' => $user->invite_code,
            'status' => $user->status,
            'diamond_balance' => (int) $user->diamond_balance,
            'created_at' => $user->created_at?->toIso8601String(),
            'inviteCode' => $user->invite_code,
            'diamondBalance' => (int) $user->diamond_balance,
            'createdAt' => $user->created_at?->toIso8601String(),
        ] : null;
        $relatedLedgers = DiamondLedger::query()
            ->where('user_id', $order->user_id)
            ->where('source_id', $order->id)
            ->whereIn('source_type', ['recharge_order', 'recharge_refund'])
            ->latest()
            ->limit(10)
            ->get()
            ->map(static fn (DiamondLedger $ledger): array => ApiContract::diamondLedger($ledger))
            ->values()
            ->all();

        return array_merge($data, [
            'user' => $userData,
            'related_diamond_ledgers' => $relatedLedgers,
            'relatedDiamondLedgers' => $relatedLedgers,
        ]);
    }

    private function formatPackage(RechargePackage $package): array
    {
        return ApiContract::rechargePackage($package);
    }

    private function applyPackageFilters($query, Request $request): void
    {
        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword): void {
                $inner->where('name', 'like', '%' . $keyword . '%')
                    ->orWhere('description', 'like', '%' . $keyword . '%')
                    ->orWhere('badge_text', 'like', '%' . $keyword . '%');
            });
        }

        if ($request->filled('status')) {
            $status = (string) $request->query('status');
            if (in_array($status, ['enabled', 'disabled'], true)) {
                $query->where('is_enabled', $status === 'enabled');
            }
        }
    }

    private function applyListFilters($query, Request $request, array $keywordColumns): void
    {
        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', (int) $request->query('user_id'));
        }

        if ($request->filled('package_id')) {
            $query->where('recharge_package_id', (int) $request->query('package_id'));
        }

        if ($request->filled('payment_channel') && (string) $request->query('payment_channel') !== 'wechat') {
            $query->whereRaw('1 = 0');
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword, $keywordColumns): void {
                foreach ($keywordColumns as $index => $column) {
                    $method = $index === 0 ? 'where' : 'orWhere';
                    $inner->{$method}($column, 'like', '%' . $keyword . '%');
                }
            });
        }
    }

    private function recordPaymentOperationFailure(
        AdminOperationLogService $log,
        Request $request,
        string $action,
        PaymentOrder $paymentOrder,
        Throwable $exception,
        array $context = [],
    ): void {
        $freshOrder = $paymentOrder->exists ? $paymentOrder->refresh() : $paymentOrder;
        $log->record($request, $action . '.failed', 'payment_order', (int) $paymentOrder->id, array_merge($context, [
            'outcome' => 'failed',
            'error' => $exception->getMessage(),
            'status' => $freshOrder->status,
            'refund_no' => $freshOrder->refund_no,
            'refund_status' => $freshOrder->refund_status,
            'payload_failures' => $this->paymentPayloadFailures($freshOrder),
        ]));
    }

    private function paymentPayloadFailures(PaymentOrder $order): array
    {
        $payloads = [
            'notify' => $order->notify_payload,
            'query' => $order->query_payload,
            'close' => $order->close_payload,
            'refund' => $order->refund_payload,
        ];

        $failures = [];
        foreach ($payloads as $key => $payload) {
            if (is_array($payload) && is_array($payload['latest_failure'] ?? null)) {
                $failures[$key] = $payload['latest_failure'];
            }
        }

        return $failures;
    }
}

