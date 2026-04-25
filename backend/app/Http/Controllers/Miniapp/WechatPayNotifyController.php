<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\WechatPayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WechatPayNotifyController extends Controller
{
    public function __invoke(Request $request, WechatPayService $pay): JsonResponse
    {
        $pay->handleNotify($request->getContent(), $request->headers->all());

        return response()->json([
            'code' => 'SUCCESS',
            'message' => '成功',
        ]);
    }
}
