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
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminUserController extends Controller
{
    public function index(Request $request): array
    {
        $query = User::query();
        $this->applyUserFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (User $user): array => $this->formatUser($user))
            ->toArray());
    }

    public function export(Request $request): StreamedResponse
    {
        $query = User::query();
        $this->applyUserFilters($query, $request);

        $users = $query
            ->latest()
            ->limit(5000)
            ->get();
        $userIds = $users->pluck('id')->all();

        $totalRecharged = PaymentOrder::query()
            ->selectRaw('user_id, COALESCE(SUM(diamonds), 0) as total')
            ->whereIn('user_id', $userIds)
            ->where('status', 'paid')
            ->groupBy('user_id')
            ->pluck('total', 'user_id');
        $totalConsumed = DiamondLedger::query()
            ->selectRaw('user_id, ABS(COALESCE(SUM(amount), 0)) as total')
            ->whereIn('user_id', $userIds)
            ->where('amount', '<', 0)
            ->groupBy('user_id')
            ->pluck('total', 'user_id');
        $invitedCounts = User::query()
            ->selectRaw('inviter_id, COUNT(*) as total')
            ->whereIn('inviter_id', $userIds)
            ->groupBy('inviter_id')
            ->pluck('total', 'inviter_id');

        $rows = $users->map(function (User $user) use ($totalRecharged, $totalConsumed, $invitedCounts): array {
            $data = (clone $user)->makeVisible(['openid', 'unionid'])->toArray();

            return [
                'id' => $data['id'] ?? '',
                'nickname' => $data['nickname'] ?? '',
                'openid' => $data['openid'] ?? '',
                'unionid' => $data['unionid'] ?? '',
                'avatar_url' => $data['avatar_url'] ?? '',
                'invite_code' => $data['invite_code'] ?? '',
                'inviter_id' => $data['inviter_id'] ?? '',
                'status' => $data['status'] ?? '',
                'diamond_balance' => $data['diamond_balance'] ?? '',
                'total_recharged_diamonds' => (int) ($totalRecharged[$user->id] ?? 0),
                'total_consumed_diamonds' => (int) ($totalConsumed[$user->id] ?? 0),
                'invited_count' => (int) ($invitedCounts[$user->id] ?? 0),
                'last_login_at' => $data['last_login_at'] ?? '',
                'created_at' => $data['created_at'] ?? '',
                'updated_at' => $data['updated_at'] ?? '',
            ];
        });

        return $this->csvDownload('users-' . now()->format('YmdHis') . '.csv', [
            'ID',
            'Nickname',
            'OpenID',
            'UnionID',
            'Avatar URL',
            'Invite Code',
            'Inviter ID',
            'Status',
            'Diamond Balance',
            'Total Recharged Diamonds',
            'Total Consumed Diamonds',
            'Invited Count',
            'Last Login At',
            'Created At',
            'Updated At',
        ], $rows);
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

    private function applyUserFilters($query, Request $request): void
    {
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
    }
}

