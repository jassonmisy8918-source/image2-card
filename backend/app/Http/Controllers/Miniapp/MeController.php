<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MeController extends Controller
{
    public function balance(Request $request): array
    {
        return $this->success(['diamonds' => (int) $request->user()?->diamond_balance]);
    }

    public function diamondLedgers(Request $request): array
    {
        return $this->success($request->user()->diamondLedgers()->latest()->paginate(20)->toArray());
    }

    public function generations(Request $request): array
    {
        return $this->success($request->user()->generationTasks()->latest()->paginate(20)->toArray());
    }

    public function orders(): array
    {
        return $this->success(['items' => []]);
    }

    public function rechargeRecords(): array
    {
        return $this->success(['items' => []]);
    }

    public function adRewardRecords(): array
    {
        return $this->success(['items' => []]);
    }

    public function inviteRewardRecords(): array
    {
        return $this->success(['items' => []]);
    }
}

