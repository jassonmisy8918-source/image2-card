<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\RewardService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AdRewardController extends Controller
{
    public function profile(Request $request, RewardService $reward): array
    {
        return $this->success($reward->adRewardProfile($request->user()));
    }

    public function claim(Request $request, RewardService $reward): array
    {
        $data = $request->validate([
            'reward_token' => ['nullable', 'string'],
            'rewardToken' => ['nullable', 'string'],
            'ad_unit_id' => ['nullable', 'string'],
            'adUnitId' => ['nullable', 'string'],
        ]);
        $rewardToken = (string) ($data['reward_token'] ?? $data['rewardToken'] ?? '');
        $adUnitId = (string) ($data['ad_unit_id'] ?? $data['adUnitId'] ?? '');
        if ($rewardToken === '') {
            throw ValidationException::withMessages([
                'reward_token' => 'The reward_token field is required.',
            ]);
        }
        if ($adUnitId === '') {
            throw ValidationException::withMessages([
                'ad_unit_id' => 'The ad_unit_id field is required.',
            ]);
        }

        return $this->success($reward->claimAdReward(
            $request->user(),
            $rewardToken,
            $adUnitId,
        ));
    }
}

