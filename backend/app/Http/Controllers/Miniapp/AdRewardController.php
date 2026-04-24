<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\RewardService;
use Illuminate\Http\Request;

class AdRewardController extends Controller
{
    public function claim(Request $request, RewardService $reward): array
    {
        $data = $request->validate([
            'reward_token' => ['required', 'string'],
            'ad_unit_id' => ['required', 'string'],
        ]);

        return $this->success($reward->grant($request->user(), 'ad', 0, $data));
    }
}

