<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentOrder;
use App\Models\RechargePackage;
use App\Services\AdminOperationLogService;
use App\Services\WechatPayService;
use App\Support\ApiContract;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AdminOrderController extends Controller
{
    public function index(Request $request): array
    {
        $query = PaymentOrder::query()->with('rechargePackage');
        $this->applyListFilters($query, $request, ['order_no', 'wechat_transaction_id']);

        return $this->success($query
            ->latest()
            ->paginate(50)
            ->through(fn (PaymentOrder $order): array => $this->formatOrder($order))
            ->toArray());
    }

    public function show(PaymentOrder $paymentOrder): array
    {
        return $this->success(['order' => $this->formatOrder($paymentOrder->load('rechargePackage'))]);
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

        $order = $pay->refundOrder($paymentOrder, $data['reason'] ?? 'Admin refund.');
        $log->record($request, 'orders.refund', 'payment_order', (int) $order->id, [
            'reason' => $data['reason'] ?? null,
        ]);

        return $this->success(['order' => $this->formatOrder($order->load('rechargePackage'))]);
    }

    public function sync(
        PaymentOrder $paymentOrder,
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): array {
        $order = $pay->syncOrderStatus($paymentOrder);
        $log->record($request, 'orders.sync_wechat_status', 'payment_order', (int) $order->id, [
            'status' => $order->status,
        ]);

        return $this->success(['order' => $this->formatOrder($order->load('rechargePackage'))]);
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

        $order = $pay->closeOrder($paymentOrder, $data['reason'] ?? 'Admin close.');
        $log->record($request, 'orders.close_wechat_order', 'payment_order', (int) $order->id, [
            'reason' => $data['reason'] ?? null,
        ]);

        return $this->success(['order' => $this->formatOrder($order->load('rechargePackage'))]);
    }

    public function queryRefund(
        PaymentOrder $paymentOrder,
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): array {
        $order = $pay->queryRefundOrder($paymentOrder);
        $log->record($request, 'orders.query_wechat_refund', 'payment_order', (int) $order->id, [
            'refund_status' => $order->refund_status,
        ]);

        return $this->success(['order' => $this->formatOrder($order->load('rechargePackage'))]);
    }

    public function packages(Request $request): array
    {
        $query = RechargePackage::query();

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword): void {
                $inner->where('name', 'like', '%' . $keyword . '%')
                    ->orWhere('description', 'like', '%' . $keyword . '%');
            });
        }

        if ($request->filled('status')) {
            $status = (string) $request->query('status');
            if (in_array($status, ['enabled', 'disabled'], true)) {
                $query->where('is_enabled', $status === 'enabled');
            }
        }

        return $this->success($query
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate(50)
            ->through(fn (RechargePackage $package): array => $this->formatPackage($package))
            ->toArray());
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
        return ApiContract::paymentOrder($order);
    }

    private function formatPackage(RechargePackage $package): array
    {
        return ApiContract::rechargePackage($package);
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
}

