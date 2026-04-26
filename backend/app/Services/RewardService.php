<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AdRewardRecord;
use App\Models\GenerationTask;
use App\Models\RewardRecord;
use App\Models\RewardRule;
use App\Models\User;
use App\Models\WechatAdConfig;
use App\Support\ApiContract;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class RewardService
{
    public function __construct(private readonly DiamondService $diamonds)
    {
    }

    public function grantByRule(User $user, string $type, array $context = []): ?array
    {
        $rule = RewardRule::query()->where('type', $type)->first();

        if ($rule === null || ! $rule->is_enabled || (int) $rule->diamonds <= 0) {
            return null;
        }

        if ($this->exceedsRuleLimits($rule, $user, $context)) {
            return null;
        }

        return $this->grant($user, $type, (int) $rule->diamonds, [
            'source_type' => $context['source_type'] ?? 'reward_rule',
            'source_id' => $context['source_id'] ?? $rule->id,
            'rule_id' => $rule->id,
        ]);
    }

    public function grant(User $user, string $type, int $diamonds, array $context = []): array
    {
        if ($diamonds <= 0) {
            return [
                'granted' => false,
                'reason' => 'non_positive_reward',
                'type' => $type,
                'diamonds' => 0,
                'context' => $context,
            ];
        }

        $sourceType = is_string($context['source_type'] ?? null) ? $context['source_type'] : ('reward:' . $type);
        $sourceId = isset($context['source_id']) && is_numeric($context['source_id'])
            ? (int) $context['source_id']
            : null;

        return DB::transaction(function () use ($user, $type, $diamonds, $context, $sourceType, $sourceId): array {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

            if ($sourceId !== null) {
                $existing = RewardRecord::query()
                    ->where('user_id', $lockedUser->id)
                    ->where('type', $type)
                    ->where('source_type', $sourceType)
                    ->where('source_id', $sourceId)
                    ->first();

                if ($existing !== null) {
                    return [
                        'granted' => false,
                        'reason' => 'already_granted',
                        'record' => $existing->toArray(),
                    ];
                }
            }

            $record = RewardRecord::query()->create([
                'user_id' => $lockedUser->id,
                'type' => $type,
                'diamonds' => $diamonds,
                'status' => 'granted',
                'source_type' => $sourceType,
                'source_id' => $sourceId,
                'claimed_at' => now(),
            ]);

            $this->diamonds->credit($lockedUser, $diamonds, 'reward:' . $type, (int) $record->id);

            return [
                'granted' => true,
                'record' => $record->toArray(),
            ];
        });
    }

    public function claimAdReward(User $user, string $rewardToken, string $adUnitId): array
    {
        $config = WechatAdConfig::query()->where('is_enabled', true)->latest('id')->first();

        if ($config === null) {
            throw new RuntimeException('Wechat ad reward is disabled.');
        }

        if ((string) $config->rewarded_video_ad_unit_id !== $adUnitId) {
            throw new RuntimeException('Invalid rewarded video ad unit.');
        }

        $today = now()->toDateString();
        $diamonds = $this->resolveAdRewardDiamonds($config);
        if ($diamonds <= 0) {
            throw new RuntimeException('Ad reward diamonds is not configured.');
        }

        return DB::transaction(function () use ($user, $rewardToken, $adUnitId, $config, $diamonds, $today): array {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

            if (AdRewardRecord::query()->where('reward_token', $rewardToken)->exists()) {
                throw new RuntimeException('Ad reward token was already claimed.');
            }

            $claimedToday = AdRewardRecord::query()
                ->where('user_id', $lockedUser->id)
                ->whereDate('reward_date', $today)
                ->count();

            if ((int) $config->daily_limit > 0 && $claimedToday >= (int) $config->daily_limit) {
                throw new RuntimeException('Daily ad reward limit reached.');
            }

            $record = AdRewardRecord::query()->create([
                'user_id' => $lockedUser->id,
                'ad_unit_id' => $adUnitId,
                'reward_token' => $rewardToken,
                'diamonds' => $diamonds,
                'reward_date' => $today,
                'status' => 'granted',
            ]);

            $reward = $this->grant($lockedUser, 'ad', $diamonds, [
                'source_type' => 'ad_reward_record',
                'source_id' => (int) $record->id,
            ]);
            $adReward = ApiContract::adRewardRecord($record->refresh());
            $rewardRecord = is_array($reward['record'] ?? null)
                ? ApiContract::rewardRecord($reward['record'], '广告奖励')
                : null;

            return [
                'ad_reward' => $adReward,
                'adReward' => $adReward,
                'reward' => array_merge($reward, [
                    'record' => $rewardRecord,
                ]),
                'reward_record' => $rewardRecord,
                'rewardRecord' => $rewardRecord,
                'granted' => (bool) ($reward['granted'] ?? false),
                'reward_diamonds' => $diamonds,
                'rewardDiamonds' => $diamonds,
                'diamond_balance' => (int) $lockedUser->refresh()->diamond_balance,
                'diamondBalance' => (int) $lockedUser->diamond_balance,
            ];
        });
    }

    public function adRewardProfile(User $user): array
    {
        $config = WechatAdConfig::query()->latest('id')->first();
        $todayClaimed = AdRewardRecord::query()
            ->where('user_id', $user->id)
            ->whereDate('reward_date', now()->toDateString())
            ->count();

        $isEnabled = $config !== null && (bool) $config->is_enabled;
        $adUnitId = $isEnabled ? (string) $config->rewarded_video_ad_unit_id : '';
        $rewardDiamonds = $config !== null ? $this->resolveAdRewardDiamonds($config) : 0;
        $dailyLimit = $config !== null ? (int) $config->daily_limit : 0;

        return ApiContract::adRewardProfile(
            $isEnabled,
            $adUnitId,
            $rewardDiamonds,
            $dailyLimit,
            $todayClaimed,
            $this->rewardRuleLines('ad', $rewardDiamonds, [
                'daily_limit' => $dailyLimit,
            ]),
        );
    }

    public function grantFirstGenerationIfEligible(GenerationTask $task): ?array
    {
        $task->loadMissing('user');

        $alreadyRewarded = RewardRecord::query()
            ->where('user_id', $task->user_id)
            ->where('type', 'first_generation')
            ->exists();

        if ($alreadyRewarded) {
            return null;
        }

        $succeededCount = GenerationTask::query()
            ->where('user_id', $task->user_id)
            ->where('status', 'succeeded')
            ->count();

        if ($succeededCount !== 1) {
            return null;
        }

        return $this->grantByRule($task->user, 'first_generation', [
            'source_type' => 'generation_task',
            'source_id' => (int) $task->id,
        ]);
    }

    private function resolveAdRewardDiamonds(WechatAdConfig $config): int
    {
        $rule = RewardRule::query()->where('type', 'ad')->first();

        if ($rule !== null && $rule->is_enabled && (int) $rule->diamonds > 0) {
            return (int) $rule->diamonds;
        }

        return (int) $config->reward_diamonds;
    }

    private function rewardRuleLines(string $type, int $diamonds, array $context = []): array
    {
        if ($diamonds <= 0) {
            return ['当前奖励未启用或未配置钻石数量。'];
        }

        $lines = match ($type) {
            'ad' => ['完整观看一次激励视频后可领取 ' . $diamonds . ' 钻石。'],
            'invite' => ['邀请新用户注册后可领取 ' . $diamonds . ' 钻石。'],
            'registration' => ['新用户注册成功后可领取 ' . $diamonds . ' 钻石。'],
            'first_generation' => ['首次成功生成图片后可领取 ' . $diamonds . ' 钻石。'],
            'first_recharge' => ['首次充值成功后可领取 ' . $diamonds . ' 钻石。'],
            default => ['奖励数量：' . $diamonds . ' 钻石。'],
        };

        $dailyLimit = isset($context['daily_limit']) && is_numeric($context['daily_limit'])
            ? (int) $context['daily_limit']
            : 0;
        if ($dailyLimit > 0) {
            $lines[] = '每日最多可领取 ' . $dailyLimit . ' 次。';
        }

        return $lines;
    }

    private function exceedsRuleLimits(RewardRule $rule, User $user, array $context): bool
    {
        $limits = is_array($rule->claim_limits) ? $rule->claim_limits : [];

        $oncePerUser = $limits['once_per_user'] ?? in_array($rule->type, [
            'registration',
            'first_generation',
            'first_recharge',
        ], true);

        if ($oncePerUser && RewardRecord::query()->where('user_id', $user->id)->where('type', $rule->type)->exists()) {
            return true;
        }

        $dailyLimit = isset($limits['daily_limit']) && is_numeric($limits['daily_limit'])
            ? (int) $limits['daily_limit']
            : 0;

        if ($dailyLimit > 0) {
            $claimedToday = RewardRecord::query()
                ->where('user_id', $user->id)
                ->where('type', $rule->type)
                ->whereDate('created_at', now()->toDateString())
                ->count();

            if ($claimedToday >= $dailyLimit) {
                return true;
            }
        }

        $sourceType = is_string($context['source_type'] ?? null) ? $context['source_type'] : null;
        $sourceId = isset($context['source_id']) && is_numeric($context['source_id'])
            ? (int) $context['source_id']
            : null;

        if ($sourceType !== null && $sourceId !== null) {
            return RewardRecord::query()
                ->where('user_id', $user->id)
                ->where('type', $rule->type)
                ->where('source_type', $sourceType)
                ->where('source_id', $sourceId)
                ->exists();
        }

        return false;
    }
}
