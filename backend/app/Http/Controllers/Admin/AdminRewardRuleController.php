<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\RewardRule;
use Illuminate\Http\Request;

class AdminRewardRuleController extends Controller
{
    public function update(string $type, Request $request): array
    {
        $data = $request->validate([
            'is_enabled' => ['required', 'boolean'],
            'diamonds' => ['required', 'integer', 'min:0'],
            'trigger_conditions' => ['nullable', 'array'],
            'claim_limits' => ['nullable', 'array'],
        ]);

        $rule = RewardRule::query()->updateOrCreate(['type' => $type], $data);

        return $this->success(['rule' => $rule->toArray()]);
    }
}

