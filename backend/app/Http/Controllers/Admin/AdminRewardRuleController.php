<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\RewardRule;
use App\Services\AdminOperationLogService;
use Illuminate\Http\Request;

class AdminRewardRuleController extends Controller
{
    public function update(string $type, Request $request, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'is_enabled' => ['required', 'boolean'],
            'diamonds' => ['required', 'integer', 'min:0'],
            'trigger_conditions' => ['nullable', 'array'],
            'claim_limits' => ['nullable', 'array'],
        ]);

        $rule = RewardRule::query()->updateOrCreate(['type' => $type], $data);
        $log->record($request, 'reward_rules.update', 'reward_rule', (int) $rule->id, $rule->toArray());

        return $this->success(['rule' => $rule->toArray()]);
    }
}

