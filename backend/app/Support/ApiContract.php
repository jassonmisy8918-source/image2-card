<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\AdRewardRecord;
use App\Models\DiamondLedger;
use App\Models\GenerationResultAction;
use App\Models\GenerationTask;
use App\Models\PaymentOrder;
use App\Models\RechargePackage;
use App\Models\RewardRule;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Support\Collection;

final class ApiContract
{
    public const REWARD_RULE_TYPES = [
        'registration',
        'invite',
        'first_generation',
        'first_recharge',
        'ad',
    ];

    private const REWARD_RULE_LABELS = [
        'registration' => '注册奖励',
        'invite' => '邀请奖励',
        'first_generation' => '首次生成奖励',
        'first_recharge' => '首充奖励',
        'ad' => '广告奖励',
    ];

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
        $resultActions = $task->relationLoaded('resultActions') ? $task->resultActions : collect();
        $imageUrls = $generatedImages->pluck('url')->filter()->values()->all();
        $actionData = $resultActions
            ->map(static fn (GenerationResultAction $action): array => self::generationResultAction($action))
            ->values()
            ->all();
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
            'result_actions' => $actionData,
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
            'resultActions' => $actionData,
            'failureReason' => $task->failure_reason,
            'completedAt' => $completedAt,
            'queuedAt' => $task->queued_at?->toIso8601String(),
            'startedAt' => $task->started_at?->toIso8601String(),
            'refundedAt' => $task->refunded_at?->toIso8601String(),
            'createdAt' => $task->created_at?->toIso8601String(),
            'updatedAt' => $task->updated_at?->toIso8601String(),
        ]);
    }

    public static function generationResultAction(GenerationResultAction $action): array
    {
        return [
            'id' => $action->id,
            'generation_task_id' => $action->generation_task_id,
            'generated_image_id' => $action->generated_image_id,
            'action' => $action->action,
            'result_index' => $action->result_index,
            'channel' => $action->channel,
            'scene' => $action->scene,
            'client_event_id' => $action->client_event_id,
            'metadata' => $action->metadata,
            'created_at' => $action->created_at?->toIso8601String(),
            'generationTaskId' => $action->generation_task_id,
            'generatedImageId' => $action->generated_image_id,
            'resultIndex' => $action->result_index,
            'clientEventId' => $action->client_event_id,
            'createdAt' => $action->created_at?->toIso8601String(),
        ];
    }

    public static function supportTicket(SupportTicket $ticket, bool $includeOperationalContext = false): array
    {
        $user = $ticket->relationLoaded('user') ? $ticket->user : null;
        $handler = $ticket->relationLoaded('handler') ? $ticket->handler : null;
        $handledAt = $ticket->handled_at?->toIso8601String();
        $closedAt = $ticket->closed_at?->toIso8601String();
        $createdAt = $ticket->created_at?->toIso8601String();
        $updatedAt = $ticket->updated_at?->toIso8601String();

        $data = [
            'id' => $ticket->id,
            'user_id' => $ticket->user_id,
            'category' => $ticket->category,
            'status' => $ticket->status,
            'priority' => $ticket->priority,
            'subject' => $ticket->subject,
            'content' => $ticket->content,
            'contact' => $ticket->contact,
            'related_type' => $ticket->related_type,
            'related_id' => $ticket->related_id,
            'client_context' => $ticket->client_context,
            'admin_reply' => $ticket->admin_reply,
            'handled_at' => $handledAt,
            'closed_at' => $closedAt,
            'created_at' => $createdAt,
            'updated_at' => $updatedAt,
            'userId' => $ticket->user_id,
            'relatedType' => $ticket->related_type,
            'relatedId' => $ticket->related_id,
            'clientContext' => $ticket->client_context,
            'adminReply' => $ticket->admin_reply,
            'handledAt' => $handledAt,
            'closedAt' => $closedAt,
            'createdAt' => $createdAt,
            'updatedAt' => $updatedAt,
        ];

        if (! $includeOperationalContext) {
            return $data;
        }

        $userSummary = $user instanceof User ? [
            'id' => $user->id,
            'nickname' => $user->nickname,
            'invite_code' => $user->invite_code,
            'inviteCode' => $user->invite_code,
            'diamond_balance' => $user->diamond_balance,
            'diamondBalance' => $user->diamond_balance,
            'status' => $user->status,
        ] : null;
        $handlerSummary = $handler ? [
            'id' => $handler->id,
            'name' => $handler->name,
            'email' => $handler->email,
        ] : null;

        return array_merge($data, [
            'user' => $userSummary,
            'handler' => $handlerSummary,
            'handled_by_admin_user_id' => $ticket->handled_by_admin_user_id,
            'handledByAdminUserId' => $ticket->handled_by_admin_user_id,
            'admin_note' => $ticket->admin_note,
            'adminNote' => $ticket->admin_note,
        ]);
    }

    public static function adRewardProfile(
        bool $isEnabled,
        string $adUnitId,
        int $rewardDiamonds,
        int $dailyLimit,
        int $todayClaimed,
        array $rules = [],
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
            'rules' => $rules,
            'isEnabled' => $isEnabled,
            'adUnitId' => $adUnitId,
            'rewardDiamonds' => $rewardDiamonds,
            'dailyLimit' => $dailyLimit,
            'todayClaimed' => $todayClaimed,
            'remainingToday' => $remainingToday,
            'canClaim' => $canClaim,
        ];
    }

    public static function rewardRule(?RewardRule $rule, string $type): array
    {
        $data = $rule?->toArray() ?? [
            'id' => null,
            'type' => $type,
            'is_enabled' => false,
            'diamonds' => 0,
            'trigger_conditions' => null,
            'claim_limits' => null,
            'created_at' => null,
            'updated_at' => null,
        ];
        $isEnabled = (bool) ($data['is_enabled'] ?? false);
        $diamonds = (int) ($data['diamonds'] ?? 0);
        $triggerConditions = self::redactSensitiveArray(is_array($data['trigger_conditions'] ?? null) ? $data['trigger_conditions'] : []);
        $claimLimits = self::redactSensitiveArray(is_array($data['claim_limits'] ?? null) ? $data['claim_limits'] : []);
        $createdAt = $rule?->created_at?->toIso8601String() ?? $data['created_at'] ?? null;
        $updatedAt = $rule?->updated_at?->toIso8601String() ?? $data['updated_at'] ?? null;

        return array_merge($data, [
            'label' => self::rewardRuleLabel($type),
            'title' => self::rewardRuleLabel($type),
            'is_enabled' => $isEnabled,
            'diamonds' => $diamonds,
            'reward_diamonds' => $diamonds,
            'trigger_conditions' => $triggerConditions,
            'claim_limits' => $claimLimits,
            'created_at' => $createdAt,
            'updated_at' => $updatedAt,
            'isEnabled' => $isEnabled,
            'rewardDiamonds' => $diamonds,
            'triggerConditions' => $triggerConditions,
            'claimLimits' => $claimLimits,
            'createdAt' => $createdAt,
            'updatedAt' => $updatedAt,
        ]);
    }

    public static function publicRewardRule(?RewardRule $rule, string $type): array
    {
        $formatted = self::rewardRule($rule, $type);

        return [
            'type' => $type,
            'label' => $formatted['label'],
            'title' => $formatted['title'],
            'is_enabled' => $formatted['is_enabled'],
            'diamonds' => $formatted['diamonds'],
            'reward_diamonds' => $formatted['reward_diamonds'],
            'trigger_conditions' => $formatted['trigger_conditions'],
            'claim_limits' => $formatted['claim_limits'],
            'isEnabled' => $formatted['isEnabled'],
            'rewardDiamonds' => $formatted['rewardDiamonds'],
            'triggerConditions' => $formatted['triggerConditions'],
            'claimLimits' => $formatted['claimLimits'],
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

    private static function rewardRuleLabel(string $type): string
    {
        return self::REWARD_RULE_LABELS[$type] ?? $type;
    }

    private static function redactSensitiveArray(array $payload): array
    {
        $redacted = [];
        foreach ($payload as $key => $value) {
            if (is_string($key) && self::isSensitiveOutputKey($key)) {
                $redacted[$key] = '[redacted]';

                continue;
            }

            $redacted[$key] = is_array($value) ? self::redactSensitiveArray($value) : $value;
        }

        return $redacted;
    }

    private static function isSensitiveOutputKey(string $key): bool
    {
        $normalized = str_replace(['-', '.'], '_', strtolower($key));
        foreach (['api_key', 'apikey', 'api_v3_key', 'authorization', 'password', 'private_key', 'secret', 'token'] as $fragment) {
            if (str_contains($normalized, $fragment)) {
                return true;
            }
        }

        return false;
    }
}
