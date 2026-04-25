<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\RewardService;
use Illuminate\Http\Request;

class AdRewardController extends Controller
{
    public function profile(Request $request, RewardService $reward): array
    {
        return $this->success($reward->adRewardProfile($request->user()));
    }

    public function claim(Request $request, RewardService $reward): array
    {
        $data = $request->validate([
            'reward_token' => ['required', 'string'],
            'ad_unit_id' => ['required', 'string'],
        ]);

        return $this->success($reward->claimAdReward(
            $request->user(),
            $data['reward_token'],
            $data['ad_unit_id'],
        ));
    }
}

