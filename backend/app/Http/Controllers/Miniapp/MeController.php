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
        $query = $request->user()->diamondLedgers();

        if ($request->filled('type')) {
            $query->where('type', (string) $request->query('type'));
        }

        if ($request->filled('source_type')) {
            $query->where('source_type', (string) $request->query('source_type'));
        }

        $this->applyDateFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request, 20, 100))
            ->through(fn ($ledger): array => ApiContract::diamondLedger($ledger))
            ->toArray());
    }

    public function generations(Request $request): array
    {
        $query = $request->user()
            ->generationTasks()
            ->with(['imageType', 'upload', 'generatedImages']);

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('image_type_id')) {
            $query->where('image_type_id', (int) $request->query('image_type_id'));
        }

        $this->applyDateFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request, 20, 100))
            ->through(fn ($task): array => ApiContract::generationTask($task))
            ->toArray());
    }

    public function orders(Request $request): array
    {
        $query = PaymentOrder::query()
            ->with('rechargePackage')
            ->where('user_id', $request->user()->id);

        $this->applyOrderFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request, 20, 100))
            ->through(fn (PaymentOrder $order): array => ApiContract::paymentOrder($order))
            ->toArray());
    }

    public function rechargeRecords(Request $request): array
    {
        $query = PaymentOrder::query()
            ->with('rechargePackage')
            ->where('user_id', $request->user()->id);

        $this->applyOrderFilters($query, $request, ['paid', 'pending']);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request, 20, 100))
            ->through(fn (PaymentOrder $order): array => ApiContract::paymentOrder($order))
            ->toArray());
    }

    public function adRewardRecords(Request $request): array
    {
        $query = AdRewardRecord::query()->where('user_id', $request->user()->id);

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        $this->applyDateFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request, 20, 100))
            ->through(fn (AdRewardRecord $record): array => ApiContract::adRewardRecord($record))
            ->toArray());
    }

    public function inviteRewardRecords(Request $request): array
    {
        $query = RewardRecord::query()
            ->where('user_id', $request->user()->id)
            ->where('type', 'invite');

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        $this->applyDateFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request, 20, 100))
            ->through(fn (RewardRecord $record): array => ApiContract::rewardRecord($record->toArray(), '邀请奖励'))
            ->toArray());
    }

    private function applyOrderFilters($query, Request $request, array $defaultStatuses = []): void
    {
        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        } elseif ($defaultStatuses !== []) {
            $query->whereIn('status', $defaultStatuses);
        }

        if ($request->filled('package_id')) {
            $query->where('recharge_package_id', (int) $request->query('package_id'));
        }

        $this->applyDateFilters($query, $request);
    }

    private function applyDateFilters($query, Request $request): void
    {
        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }
    }
}
