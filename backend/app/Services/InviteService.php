<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\InviteRelation;
use App\Models\RewardRecord;
use App\Models\RewardRule;
use App\Models\User;
use App\Support\ApiContract;
use Illuminate\Support\Facades\DB;

class InviteService
{
    public function __construct(private readonly RewardService $rewards)
    {
    }

    public function info(User $user): array
    {
        $inviteCount = InviteRelation::query()->where('inviter_id', $user->id)->count();
        $rewardedCount = InviteRelation::query()
            ->where('inviter_id', $user->id)
            ->whereNotNull('rewarded_at')
            ->count();

        $latestRewards = RewardRecord::query()
            ->where('user_id', $user->id)
            ->where('type', 'invite')
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (RewardRecord $record): array => ApiContract::rewardRecord($record->toArray(), '邀请奖励'));

        $rule = RewardRule::query()->where('type', 'invite')->first();
        $rewardDiamonds = $rule !== null && $rule->is_enabled ? (int) $rule->diamonds : 0;

        return ApiContract::inviteProfile(
            $user,
            $inviteCount,
            $rewardedCount,
            $latestRewards,
            $rewardDiamonds,
            $this->inviteRuleLines($rule, $rewardDiamonds),
        );
    }

    public function grantInviteReward(User $invitee): ?array
    {
        if ($invitee->inviter_id === null) {
            return null;
        }

        return DB::transaction(function () use ($invitee): ?array {
            $relation = InviteRelation::query()
                ->where('invitee_id', $invitee->id)
                ->where('inviter_id', $invitee->inviter_id)
                ->lockForUpdate()
                ->first();

            if ($relation === null || $relation->rewarded_at !== null) {
                return null;
            }

            $inviter = User::query()->lockForUpdate()->find($invitee->inviter_id);
            if ($inviter === null) {
                return null;
            }

            $reward = $this->rewards->grantByRule($inviter, 'invite', [
                'source_type' => 'invite_relation',
                'source_id' => (int) $relation->id,
            ]);

            if ($reward !== null && ($reward['granted'] ?? false)) {
                $relation->forceFill(['rewarded_at' => now()])->save();
            }

            return $reward;
        });
    }

    private function inviteRuleLines(?RewardRule $rule, int $rewardDiamonds): array
    {
        if ($rule === null || ! $rule->is_enabled || $rewardDiamonds <= 0) {
            return ['邀请奖励当前未启用。'];
        }

        $lines = [
            '邀请新用户注册后可领取 ' . $rewardDiamonds . ' 钻石。',
            '同一被邀请用户最多结算一次邀请奖励。',
        ];
        $limits = is_array($rule->claim_limits) ? $rule->claim_limits : [];
        $dailyLimit = isset($limits['daily_limit']) && is_numeric($limits['daily_limit'])
            ? (int) $limits['daily_limit']
            : 0;

        if ($dailyLimit > 0) {
            $lines[] = '每位邀请人每日最多结算 ' . $dailyLimit . ' 次邀请奖励。';
        }

        return $lines;
    }
}
