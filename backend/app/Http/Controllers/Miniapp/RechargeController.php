<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\RechargePackage;
use App\Services\WechatPayService;
use App\Support\ApiContract;
use Illuminate\Http\Request;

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
            'package_id' => ['required', 'integer'],
        ]);

        $package = RechargePackage::query()->findOrFail($data['package_id']);

        return $this->accepted($pay->createRechargePayment($request->user(), $package));
    }

}

