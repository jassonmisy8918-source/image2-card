<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\PaymentOrder;
use App\Models\RechargePackage;
use App\Services\WechatPayService;
use App\Support\ApiContract;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class RechargeController extends Controller
{
    public function index(): array
    {
        return $this->success([
            'items' => RechargePackage::query()
                ->where('is_enabled', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->map(fn (RechargePackage $package): array => ApiContract::rechargePackage($package))
                ->all(),
        ]);
    }

    public function store(Request $request, WechatPayService $pay): array
    {
        $data = $request->validate([
            'package_id' => ['nullable', 'integer'],
            'packageId' => ['nullable', 'integer'],
        ]);

        $packageId = $data['package_id'] ?? $data['packageId'] ?? null;
        if ($packageId === null) {
            throw ValidationException::withMessages([
                'package_id' => 'The package_id field is required.',
            ]);
        }

        $package = RechargePackage::query()->findOrFail($packageId);

        return $this->accepted($pay->createRechargePayment($request->user(), $package));
    }

    public function show(Request $request, PaymentOrder $paymentOrder): array
    {
        $order = $this->ownedOrder($request, $paymentOrder);

        return $this->success(['order' => ApiContract::paymentOrder($order->load('rechargePackage'))]);
    }

    public function sync(Request $request, PaymentOrder $paymentOrder, WechatPayService $pay): array
    {
        $order = $this->ownedOrder($request, $paymentOrder);

        if ($order->status === 'pending') {
            $order = $pay->syncOrderStatus($order);
        }

        return $this->success(['order' => ApiContract::paymentOrder($order->load('rechargePackage'))]);
    }

    private function ownedOrder(Request $request, PaymentOrder $paymentOrder): PaymentOrder
    {
        if ((int) $paymentOrder->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        return $paymentOrder;
    }
}

