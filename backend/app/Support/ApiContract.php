<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\GenerationTask;
use App\Models\PaymentOrder;
use App\Models\RechargePackage;
use App\Models\User;
use Illuminate\Support\Collection;

final class ApiContract
{
    public static function rechargePackage(RechargePackage $package): array
    {
        return array_merge($package->toArray(), [
            'amount_cents' => (int) $package->price_cents,
            'total_diamonds' => (int) $package->diamonds + (int) $package->bonus_diamonds,
            'badge_text' => $package->badge_text,
            'amountCents' => (int) $package->price_cents,
            'bonusDiamonds' => (int) $package->bonus_diamonds,
            'totalDiamonds' => (int) $package->diamonds + (int) $package->bonus_diamonds,
            'badgeText' => $package->badge_text,
            'isEnabled' => (bool) $package->is_enabled,
        ]);
    }

    public static function paymentOrder(PaymentOrder $order, bool $includeOperationalPayloads = false): array
    {
        $data = $order->toArray();
        if (! $includeOperationalPayloads) {
            unset(
                $data['prepay_payload'],
                $data['notify_payload'],
                $data['query_payload'],
                $data['close_payload'],
                $data['refund_payload'],
            );
        }

        $package = $order->relationLoaded('rechargePackage') ? $order->rechargePackage : null;
        $packageData = $package instanceof RechargePackage ? self::rechargePackage($package) : null;
        $notifyPayload = is_array($order->notify_payload) ? $order->notify_payload : [];
        $refundPayload = is_array($order->refund_payload) ? $order->refund_payload : [];
        $refundNotifyPayload = is_array($refundPayload['latest_notify'] ?? null)
            ? $refundPayload['latest_notify']
            : null;
        $refundNotifyStatus = is_array($refundNotifyPayload)
            ? ($refundNotifyPayload['status'] ?? null)
            : null;

        $payloadAliases = $includeOperationalPayloads ? [
            'prepayPayload' => $order->prepay_payload,
            'notifyPayload' => $order->notify_payload,
            'queryPayload' => $order->query_payload,
            'closePayload' => $order->close_payload,
            'refundPayload' => $order->refund_payload,
            'refund_notify_payload' => $refundNotifyPayload,
            'refund_notify_status' => $refundNotifyStatus,
            'notify_failure_payload' => is_array($notifyPayload['latest_failure'] ?? null) ? $notifyPayload['latest_failure'] : null,
            'refund_failure_payload' => is_array($refundPayload['latest_failure'] ?? null) ? $refundPayload['latest_failure'] : null,
            'refundNotifyPayload' => $refundNotifyPayload,
            'refundNotifyStatus' => $refundNotifyStatus,
            'notifyFailurePayload' => is_array($notifyPayload['latest_failure'] ?? null) ? $notifyPayload['latest_failure'] : null,
            'refundFailurePayload' => is_array($refundPayload['latest_failure'] ?? null) ? $refundPayload['latest_failure'] : null,
        ] : [];

        return array_merge($data, [
            'package' => $packageData,
            'package_id' => $order->recharge_package_id,
            'package_name' => $package?->name,
            'payment_channel' => 'wechat',
            'transaction_id' => $order->wechat_transaction_id,
            'refund_no' => $order->refund_no,
            'wechat_refund_id' => $order->wechat_refund_id,
            'refund_status' => $order->refund_status,
            'refund_reason' => $order->refund_reason,
            'refund_requested_at' => $order->refund_requested_at?->toIso8601String(),
            'paid_at' => $order->paid_at?->toIso8601String(),
            'closed_at' => $order->closed_at?->toIso8601String(),
            'refunded_at' => $order->refunded_at?->toIso8601String(),
            'created_at' => $order->created_at?->toIso8601String(),
            'updated_at' => $order->updated_at?->toIso8601String(),
            'orderNo' => $order->order_no,
            'packageId' => $order->recharge_package_id,
            'packageName' => $package?->name,
            'paymentChannel' => 'wechat',
            'transactionId' => $order->wechat_transaction_id,
            'amountCents' => (int) $order->amount_cents,
            'refundNo' => $order->refund_no,
            'wechatRefundId' => $order->wechat_refund_id,
            'refundStatus' => $order->refund_status,
            'refundReason' => $order->refund_reason,
            'refundRequestedAt' => $order->refund_requested_at?->toIso8601String(),
            'paidAt' => $order->paid_at?->toIso8601String(),
            'closedAt' => $order->closed_at?->toIso8601String(),
            'refundedAt' => $order->refunded_at?->toIso8601String(),
            'createdAt' => $order->created_at?->toIso8601String(),
            'updatedAt' => $order->updated_at?->toIso8601String(),
        ], $payloadAliases);
    }

    public static function generationTask(GenerationTask $task): array
    {
        $data = $task->toArray();
        $imageType = $task->relationLoaded('imageType') ? $task->imageType : null;
        $upload = $task->relationLoaded('upload') ? $task->upload : null;
        $generatedImages = $task->relationLoaded('generatedImages') ? $task->generatedImages : collect();
        $imageUrls = $generatedImages->pluck('url')->filter()->values()->all();
        $completedAt = $task->finished_at?->toIso8601String();
        $requestPayload = is_array($task->request_payload) ? $task->request_payload : [];
        $inputParams = is_array($requestPayload['input_params'] ?? null) ? $requestPayload['input_params'] : [];

        return array_merge($data, [
            'image_type_name' => $imageType?->name,
            'prompt' => $task->prompt_snapshot,
            'cost_diamonds' => (int) $task->diamonds_cost,
            'input_payload' => $requestPayload,
            'input_image_url' => $upload?->url,
            'result_images' => $imageUrls,
            'generated_images' => $imageUrls,
            'completed_at' => $completedAt,
            'imageTypeId' => $task->image_type_id,
            'imageTypeName' => $imageType?->name,
            'generateCount' => (int) (($inputParams['count'] ?? null) ?: count($imageUrls)),
            'costDiamonds' => (int) $task->diamonds_cost,
            'inputPayload' => $requestPayload,
            'inputImageUrl' => $upload?->url,
            'resultImages' => $imageUrls,
            'generatedImages' => $imageUrls,
            'failureReason' => $task->failure_reason,
            'completedAt' => $completedAt,
            'createdAt' => $task->created_at?->toIso8601String(),
            'updatedAt' => $task->updated_at?->toIso8601String(),
        ]);
    }

    public static function adRewardProfile(
        bool $isEnabled,
        string $adUnitId,
        int $rewardDiamonds,
        int $dailyLimit,
        int $todayClaimed,
    ): array {
        $remainingToday = $dailyLimit <= 0 ? null : max(0, $dailyLimit - $todayClaimed);
        $canClaim = $isEnabled && $rewardDiamonds > 0 && ($dailyLimit <= 0 || $todayClaimed < $dailyLimit);

        return [
            'is_enabled' => $isEnabled,
            'ad_unit_id' => $adUnitId,
            'reward_diamonds' => $rewardDiamonds,
            'daily_limit' => $dailyLimit,
            'today_claimed' => $todayClaimed,
            'remaining_today' => $remainingToday,
            'can_claim' => $canClaim,
            'isEnabled' => $isEnabled,
            'adUnitId' => $adUnitId,
            'rewardDiamonds' => $rewardDiamonds,
            'dailyLimit' => $dailyLimit,
            'todayClaimed' => $todayClaimed,
            'remainingToday' => $remainingToday,
            'canClaim' => $canClaim,
        ];
    }

    /**
     * @param Collection<int, mixed>|array<int, mixed> $latestRewards
     * @param array<int, string> $rules
     */
    public static function inviteProfile(
        User $user,
        int $inviteCount,
        int $rewardedCount,
        Collection|array $latestRewards,
        int $rewardDiamonds = 0,
        array $rules = [],
    ): array {
        $rewards = $latestRewards instanceof Collection ? $latestRewards->values()->all() : array_values($latestRewards);

        return [
            'invite_code' => $user->invite_code,
            'invite_count' => $inviteCount,
            'rewarded_count' => $rewardedCount,
            'reward_diamonds' => $rewardDiamonds,
            'rules' => $rules,
            'latest_rewards' => $rewards,
            'inviteCode' => $user->invite_code,
            'inviteCount' => $inviteCount,
            'rewardedCount' => $rewardedCount,
            'rewardDiamonds' => $rewardDiamonds,
            'latestRewards' => $rewards,
        ];
    }

    public static function rewardRecord(array $data, string $defaultTitle): array
    {
        $diamonds = (int) ($data['diamonds'] ?? 0);
        $createdAt = $data['created_at'] ?? null;

        return array_merge($data, [
            'title' => $data['title'] ?? $defaultTitle,
            'reward_diamonds' => $diamonds,
            'rewardDiamonds' => $diamonds,
            'createdAt' => $createdAt,
        ]);
    }
}
