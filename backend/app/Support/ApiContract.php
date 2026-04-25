<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\AdRewardRecord;
use App\Models\DiamondLedger;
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
            'priceCents' => (int) $package->price_cents,
            'bonusDiamonds' => (int) $package->bonus_diamonds,
            'totalDiamonds' => (int) $package->diamonds + (int) $package->bonus_diamonds,
            'badgeText' => $package->badge_text,
            'sortOrder' => (int) $package->sort_order,
            'isEnabled' => (bool) $package->is_enabled,
            'createdAt' => $package->created_at?->toIso8601String(),
            'updatedAt' => $package->updated_at?->toIso8601String(),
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
        $prepayPayload = is_array($order->prepay_payload) ? $order->prepay_payload : [];
        $prepayId = is_string($prepayPayload['prepay_id'] ?? null) ? $prepayPayload['prepay_id'] : null;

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
            'prepay_id' => $prepayId,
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
            'title' => $package?->name ?? $order->order_no,
            'orderNo' => $order->order_no,
            'packageId' => $order->recharge_package_id,
            'packageName' => $package?->name,
            'paymentChannel' => 'wechat',
            'prepayId' => $prepayId,
            'transactionId' => $order->wechat_transaction_id,
            'wechatTransactionId' => $order->wechat_transaction_id,
            'amount' => round(((int) $order->amount_cents) / 100, 2),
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
        $count = (int) (($inputParams['count'] ?? null) ?: count($imageUrls));
        $progress = match ((string) $task->status) {
            'succeeded', 'done' => 100,
            'processing' => 60,
            'queued' => 20,
            'failed', 'cancelled' => 100,
            default => 0,
        };

        return array_merge($data, [
            'image_type_name' => $imageType?->name,
            'prompt' => $task->prompt_snapshot,
            'cost_diamonds' => (int) $task->diamonds_cost,
            'diamonds' => (int) $task->diamonds_cost,
            'count' => $count,
            'progress' => $progress,
            'input_payload' => $requestPayload,
            'input_image_url' => $upload?->url,
            'result_images' => $imageUrls,
            'generated_images' => $imageUrls,
            'stored_images' => $imageUrls,
            'completed_at' => $completedAt,
            'queued_at' => $task->queued_at?->toIso8601String(),
            'started_at' => $task->started_at?->toIso8601String(),
            'refunded_at' => $task->refunded_at?->toIso8601String(),
            'created_at' => $task->created_at?->toIso8601String(),
            'updated_at' => $task->updated_at?->toIso8601String(),
            'imageTypeId' => $task->image_type_id,
            'imageTypeName' => $imageType?->name,
            'generateCount' => $count,
            'costDiamonds' => (int) $task->diamonds_cost,
            'inputPayload' => $requestPayload,
            'inputImageUrl' => $upload?->url,
            'resultImages' => $imageUrls,
            'generatedImages' => $imageUrls,
            'storedImages' => $imageUrls,
            'failureReason' => $task->failure_reason,
            'completedAt' => $completedAt,
            'queuedAt' => $task->queued_at?->toIso8601String(),
            'startedAt' => $task->started_at?->toIso8601String(),
            'refundedAt' => $task->refunded_at?->toIso8601String(),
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
            'rules' => [],
            'isEnabled' => $isEnabled,
            'adUnitId' => $adUnitId,
            'rewardDiamonds' => $rewardDiamonds,
            'dailyLimit' => $dailyLimit,
            'todayClaimed' => $todayClaimed,
            'remainingToday' => $remainingToday,
            'canClaim' => $canClaim,
        ];
    }

    public static function diamondLedger(DiamondLedger $ledger): array
    {
        $amount = (int) $ledger->amount;

        return array_merge($ledger->toArray(), [
            'title' => self::diamondLedgerTitle($ledger),
            'change' => $amount,
            'source' => self::diamondLedgerSource($ledger),
            'created_at' => $ledger->created_at?->toIso8601String(),
            'balanceBefore' => (int) $ledger->balance_before,
            'balanceAfter' => (int) $ledger->balance_after,
            'sourceType' => $ledger->source_type,
            'sourceId' => $ledger->source_id,
            'createdAt' => $ledger->created_at?->toIso8601String(),
        ]);
    }

    public static function adRewardRecord(AdRewardRecord $record): array
    {
        return array_merge($record->toArray(), [
            'title' => '广告奖励',
            'type' => 'ad',
            'reward_diamonds' => (int) $record->diamonds,
            'created_at' => $record->created_at?->toIso8601String(),
            'updated_at' => $record->updated_at?->toIso8601String(),
            'rewardDiamonds' => (int) $record->diamonds,
            'adUnitId' => $record->ad_unit_id,
            'rewardToken' => $record->reward_token,
            'rewardDate' => $record->reward_date?->toDateString(),
            'createdAt' => $record->created_at?->toIso8601String(),
            'updatedAt' => $record->updated_at?->toIso8601String(),
        ]);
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
            'granted_at' => $data['claimed_at'] ?? $createdAt,
            'rewardDiamonds' => $diamonds,
            'sourceType' => $data['source_type'] ?? null,
            'sourceId' => $data['source_id'] ?? null,
            'failureReason' => $data['failure_reason'] ?? null,
            'claimedAt' => $data['claimed_at'] ?? null,
            'grantedAt' => $data['claimed_at'] ?? $createdAt,
            'createdAt' => $createdAt,
        ]);
    }

    private static function diamondLedgerTitle(DiamondLedger $ledger): string
    {
        return match ((string) $ledger->source_type) {
            'generation_task' => '图片生成',
            'generation_refund' => '生成退款',
            'generation_retry' => '重新生成',
            'recharge_order' => '充值到账',
            'recharge_refund' => '充值退款',
            'admin_adjustment' => '人工调整',
            default => $ledger->amount >= 0 ? '钻石收入' : '钻石支出',
        };
    }

    private static function diamondLedgerSource(DiamondLedger $ledger): string
    {
        $sourceType = (string) $ledger->source_type;

        if (str_starts_with($sourceType, 'generation_') || $sourceType === 'generation_task') {
            return 'generation';
        }

        if (str_starts_with($sourceType, 'recharge_')) {
            return $sourceType === 'recharge_refund' ? 'refund' : 'recharge';
        }

        if (str_starts_with($sourceType, 'reward:')) {
            return 'reward';
        }

        return $ledger->amount >= 0 ? 'reward' : 'generation';
    }
}
