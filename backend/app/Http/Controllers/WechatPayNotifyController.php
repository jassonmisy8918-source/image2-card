<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Services\AdminOperationLogService;
use App\Services\WechatPayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class WechatPayNotifyController extends Controller
{
    public function payment(
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): JsonResponse {
        return $this->handleNotify($request, $pay, $log, 'payment');
    }

    public function refund(
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): JsonResponse {
        return $this->handleNotify($request, $pay, $log, 'refund');
    }

    private function handleNotify(
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
        string $type,
    ): JsonResponse {
        try {
            if ($type === 'refund') {
                $pay->handleRefundNotify($request->getContent(), $request->headers->all());
            } else {
                $pay->handlePaymentNotify($request->getContent(), $request->headers->all());
            }

            return response()->json([
                'code' => 'SUCCESS',
                'message' => 'OK',
            ]);
        } catch (Throwable $exception) {
            $failure = $pay->recordNotifyFailure(
                $type,
                $request->getContent(),
                $request->headers->all(),
                $exception,
            );
            $targetId = isset($failure['payment_order_id']) ? (int) $failure['payment_order_id'] : null;

            try {
                $log->record(
                    $request,
                    'orders.wechat_' . $type . '_notify.failed',
                    'payment_order',
                    $targetId,
                    array_merge(['outcome' => 'failed'], $failure),
                );
            } catch (Throwable) {
                // Keep the WeChat retry response deterministic even if the audit write fails.
            }

            return response()->json([
                'code' => 'FAIL',
                'message' => $exception->getMessage(),
            ], 500);
        }
    }
}
