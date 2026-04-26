<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\RewardRule;
use App\Support\ApiContract;

class RewardRuleController extends Controller
{
    public function index(): array
    {
        $rules = $this->rulesByType();
        $items = [];
        foreach (ApiContract::REWARD_RULE_TYPES as $type) {
            $items[] = ApiContract::publicRewardRule($rules[$type] ?? null, $type);
        }

        return $this->success([
            'items' => $items,
            'rules' => $items,
            'by_type' => $this->byType($items),
            'byType' => $this->byType($items),
            'profile' => $this->profile($items),
        ]);
    }

    public function show(string $type): array
    {
        abort_unless(in_array($type, ApiContract::REWARD_RULE_TYPES, true), 404);

        return $this->success([
            'rule' => ApiContract::publicRewardRule($this->rulesByType()[$type] ?? null, $type),
        ]);
    }

    private function rulesByType(): array
    {
        return RewardRule::query()
            ->whereIn('type', ApiContract::REWARD_RULE_TYPES)
            ->get()
            ->keyBy('type')
            ->all();
    }

    private function byType(array $items): array
    {
        $byType = [];
        foreach ($items as $item) {
            $byType[(string) $item['type']] = $item;
        }

        return $byType;
    }

    private function profile(array $items): array
    {
        $byType = $this->byType($items);

        return [
            'registration_reward_diamonds' => $this->enabledDiamonds($byType, 'registration'),
            'invite_reward_diamonds' => $this->enabledDiamonds($byType, 'invite'),
            'first_generation_reward_diamonds' => $this->enabledDiamonds($byType, 'first_generation'),
            'first_recharge_reward_diamonds' => $this->enabledDiamonds($byType, 'first_recharge'),
            'ad_reward_diamonds' => $this->enabledDiamonds($byType, 'ad'),
            'registrationRewardDiamonds' => $this->enabledDiamonds($byType, 'registration'),
            'inviteRewardDiamonds' => $this->enabledDiamonds($byType, 'invite'),
            'firstGenerationRewardDiamonds' => $this->enabledDiamonds($byType, 'first_generation'),
            'firstRechargeRewardDiamonds' => $this->enabledDiamonds($byType, 'first_recharge'),
            'adRewardDiamonds' => $this->enabledDiamonds($byType, 'ad'),
        ];
    }

    private function enabledDiamonds(array $byType, string $type): int
    {
        $rule = $byType[$type] ?? [];

        if (! (bool) ($rule['is_enabled'] ?? false)) {
            return 0;
        }

        return (int) ($rule['diamonds'] ?? 0);
    }
}
