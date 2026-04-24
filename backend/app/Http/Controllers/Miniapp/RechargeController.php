<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\RechargePackage;
use App\Services\WechatPayService;
use Illuminate\Http\Request;

class RechargeController extends Controller
{
    public function store(Request $request, WechatPayService $pay): array
    {
        $data = $request->validate([
            'package_id' => ['required', 'integer'],
        ]);

        $package = RechargePackage::query()->findOrFail($data['package_id']);

        return $this->accepted(['order' => $pay->createRechargeOrder($request->user(), $package)->toArray()]);
    }
}

