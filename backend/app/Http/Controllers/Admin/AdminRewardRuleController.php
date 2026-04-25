<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\RewardRule;
use App\Services\AdminOperationLogService;
use Illuminate\Http\Request;

class AdminRewardRuleController extends Controller
{
    private const OPERABLE_TYPES = [
        'registration',
        'invite',
        'first_generation',
        'first_recharge',
        'ad',
    ];

    public function index(): array
    {
        $rules = RewardRule::query()
            ->whereIn('type', self::OPERABLE_TYPES)
            ->get()
            ->keyBy('type');

        $items = [];
        foreach (self::OPERABLE_TYPES as $type) {
            $items[] = $this->formatRule($rules->get($type), $type);
        }

        return $this->success(['items' => $items]);
    }

    public function show(string $type): array
    {
        $this->assertOperableType($type);

        return $this->success([
            'rule' => $this->formatRule(RewardRule::query()->where('type', $type)->first(), $type),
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

        return $this->success(['rule' => $this->formatRule($rule, $type)]);
    }

    private function assertOperableType(string $type): void
    {
        abort_unless(in_array($type, self::OPERABLE_TYPES, true), 404);
    }

    private function formatRule(?RewardRule $rule, string $type): array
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

        return array_merge($data, [
            'isEnabled' => (bool) ($data['is_enabled'] ?? false),
            'triggerConditions' => $data['trigger_conditions'] ?? null,
            'claimLimits' => $data['claim_limits'] ?? null,
            'createdAt' => $data['created_at'] ?? null,
            'updatedAt' => $data['updated_at'] ?? null,
        ]);
    }
}

