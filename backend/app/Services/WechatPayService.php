<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\PaymentOrder;
use App\Models\RechargePackage;
use App\Models\User;

class WechatPayService
{
    public function createRechargeOrder(User $user, RechargePackage $package): PaymentOrder
    {
        return PaymentOrder::query()->create([
            'user_id' => $user->id,
            'recharge_package_id' => $package->id,
            'order_no' => 'R' . now()->format('YmdHis') . random_int(100000, 999999),
            'amount_cents' => $package->price_cents,
            'diamonds' => $package->diamonds + $package->bonus_diamonds,
            'status' => 'pending',
        ]);
    }

    public function verifyNotify(array $payload, array $headers): bool
    {
        return $payload !== [] && $headers !== [];
    }
}

