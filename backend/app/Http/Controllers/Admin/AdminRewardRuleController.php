<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\RewardRule;
use App\Services\AdminOperationLogService;
use App\Support\ApiContract;
use Illuminate\Http\Request;

class AdminRewardRuleController extends Controller
{
    public function index(): array
    {
        $rules = RewardRule::query()
            ->whereIn('type', ApiContract::REWARD_RULE_TYPES)
            ->get()
            ->keyBy('type');

        $items = [];
        foreach (ApiContract::REWARD_RULE_TYPES as $type) {
            $items[] = ApiContract::rewardRule($rules->get($type), $type);
        }

        return $this->success(['items' => $items]);
    }

    public function show(string $type): array
    {
        $this->assertOperableType($type);

        return $this->success([
            'rule' => ApiContract::rewardRule(RewardRule::query()->where('type', $type)->first(), $type),
        ]);
    }

    public function update(string $type, Request $request, AdminOperationLogService $log): array
    {
        $this->assertOperableType($type);

        $data = $request->validate([
            'is_enabled' => ['required', 'boolean'],
            'diamonds' => ['required', 'integer', 'min:0'],
            'trigger_conditions' => ['nullable', 'array'],
            'claim_limits' => ['nullable', 'array'],
        ]);

        $rule = RewardRule::query()->updateOrCreate(['type' => $type], $data);
        $log->record($request, 'reward_rules.update', 'reward_rule', (int) $rule->id, $rule->toArray());

        return $this->success(['rule' => ApiContract::rewardRule($rule, $type)]);
    }

    private function assertOperableType(string $type): void
    {
        abort_unless(in_array($type, ApiContract::REWARD_RULE_TYPES, true), 404);
    }
}

