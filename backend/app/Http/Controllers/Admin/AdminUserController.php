<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DiamondLedger;
use App\Models\PaymentOrder;
use App\Models\User;
use App\Services\AdminOperationLogService;
use App\Services\DiamondService;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    public function index(Request $request): array
    {
        $query = User::query();

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword): void {
                $inner->where('nickname', 'like', '%' . $keyword . '%')
                    ->orWhere('openid', 'like', '%' . $keyword . '%')
                    ->orWhere('unionid', 'like', '%' . $keyword . '%')
                    ->orWhere('invite_code', 'like', '%' . $keyword . '%');
            });
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (User $user): array => $this->formatUser($user))
            ->toArray());
    }

    public function show(User $user): array
    {
        return $this->success(['user' => $this->formatUser($user)]);
    }

    public function adjustDiamonds(User $user, Request $request, DiamondService $diamonds, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'amount' => ['required', 'integer', 'not_in:0'],
            'reason' => ['nullable', 'string', 'max:255'],
            'remark' => ['nullable', 'string', 'max:255'],
        ]);

        $amount = (int) $data['amount'];
        $remark = $data['remark'] ?? $data['reason'] ?? null;
        if ($amount > 0) {
            $diamonds->credit($user, $amount, 'admin_adjustment', null, $remark);
        } else {
            $diamonds->debit($user, abs($amount), 'admin_adjustment', null, $remark);
        }

        $log->record($request, 'users.diamonds.adjust', 'user', (int) $user->id, [
            'amount' => $amount,
            'remark' => $remark,
        ]);

        return $this->success(['user' => $this->formatUser($user->refresh())]);
    }

    private function formatUser(User $user): array
    {
        $data = (clone $user)->makeVisible(['openid', 'unionid'])->toArray();
        $totalRecharged = (int) PaymentOrder::query()
            ->where('user_id', $user->id)
            ->where('status', 'paid')
            ->sum('diamonds');
        $totalConsumed = abs((int) DiamondLedger::query()
            ->where('user_id', $user->id)
            ->where('amount', '<', 0)
            ->sum('amount'));
        $invitedCount = User::query()->where('inviter_id', $user->id)->count();

        return array_merge($data, [
            'total_recharged_diamonds' => $totalRecharged,
            'total_consumed_diamonds' => $totalConsumed,
            'invited_count' => $invitedCount,
            'totalRechargedDiamonds' => $totalRecharged,
            'totalConsumedDiamonds' => $totalConsumed,
            'invitedCount' => $invitedCount,
        ]);
    }
}

