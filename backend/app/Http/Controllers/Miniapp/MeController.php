<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\AdRewardRecord;
use App\Models\PaymentOrder;
use App\Models\RewardRecord;
use App\Support\ApiContract;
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
        return $this->success($request->user()
            ->generationTasks()
            ->with(['imageType', 'upload', 'generatedImages'])
            ->latest()
            ->paginate(20)
            ->through(fn ($task): array => ApiContract::generationTask($task))
            ->toArray());
    }

    public function orders(Request $request): array
    {
        return $this->success(PaymentOrder::query()
            ->with('rechargePackage')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->paginate(20)
            ->through(fn (PaymentOrder $order): array => ApiContract::paymentOrder($order))
            ->toArray());
    }

    public function rechargeRecords(Request $request): array
    {
        return $this->success(PaymentOrder::query()
            ->with('rechargePackage')
            ->where('user_id', $request->user()->id)
            ->whereIn('status', ['paid', 'pending'])
            ->latest()
            ->paginate(20)
            ->through(fn (PaymentOrder $order): array => ApiContract::paymentOrder($order))
            ->toArray());
    }

    public function adRewardRecords(Request $request): array
    {
        return $this->success(AdRewardRecord::query()
            ->where('user_id', $request->user()->id)
            ->latest()
            ->paginate(20)
            ->through(fn (AdRewardRecord $record): array => ApiContract::rewardRecord($record->toArray(), 'Ad reward'))
            ->toArray());
    }

    public function inviteRewardRecords(Request $request): array
    {
        return $this->success(RewardRecord::query()
            ->where('user_id', $request->user()->id)
            ->where('type', 'invite')
            ->latest()
            ->paginate(20)
            ->through(fn (RewardRecord $record): array => ApiContract::rewardRecord($record->toArray(), 'Invite reward'))
            ->toArray());
    }
}
