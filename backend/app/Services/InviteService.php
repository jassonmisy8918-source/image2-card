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
            ->map(fn (RewardRecord $record): array => ApiContract::rewardRecord($record->toArray(), 'Invite reward'));

        $rule = RewardRule::query()->where('type', 'invite')->first();
        $rewardDiamonds = $rule !== null && $rule->is_enabled ? (int) $rule->diamonds : 0;
        $rules = [
            '好友使用你的邀请码注册后，系统按后台邀请规则发放钻石奖励。',
            '同一好友只会结算一次邀请奖励。',
            '奖励到账以服务端结算记录为准。',
        ];

        return ApiContract::inviteProfile($user, $inviteCount, $rewardedCount, $latestRewards, $rewardDiamonds, $rules);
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
}
