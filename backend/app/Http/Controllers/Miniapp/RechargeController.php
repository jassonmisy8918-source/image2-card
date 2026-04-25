<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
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
}

