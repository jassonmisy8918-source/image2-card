<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DiamondLedger;
use App\Models\InviteRelation;
use App\Models\PaymentOrder;
use App\Models\RewardRecord;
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
        return $this->success(['user' => $this->formatUser($user, true)]);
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

    public function updateStatus(User $user, Request $request, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:active,disabled'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $previousStatus = (string) $user->status;
        $nextStatus = (string) $data['status'];
        $reason = trim((string) ($data['reason'] ?? ''));

        if ($previousStatus !== $nextStatus) {
            $user->forceFill(['status' => $nextStatus])->save();
        }

        $log->record($request, 'users.status.update', 'user', (int) $user->id, [
            'previous_status' => $previousStatus,
            'next_status' => $nextStatus,
            'reason' => $reason !== '' ? $reason : null,
        ]);

        return $this->success([
            'user' => $this->formatUser($user->refresh()),
            'status_changed' => $previousStatus !== $nextStatus,
            'statusChanged' => $previousStatus !== $nextStatus,
        ]);
    }

    public function batchUpdateStatus(Request $request, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'min:1'],
            'status' => ['required', 'string', 'in:active,disabled'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $ids = array_values(array_unique(array_map('intval', $data['ids'])));
        $nextStatus = (string) $data['status'];
        $reason = trim((string) ($data['reason'] ?? ''));
        $usersById = User::query()
            ->whereIn('id', $ids)
            ->get()
            ->keyBy('id');

        $succeeded = [];
        $failed = [];

        foreach ($ids as $id) {
            /** @var User|null $user */
            $user = $usersById->get($id);
            if (! $user instanceof User) {
                $failed[] = [
                    'id' => $id,
                    'reason' => 'not_found',
                ];
                continue;
            }

            $previousStatus = (string) $user->status;
            try {
                if ($previousStatus !== $nextStatus) {
                    $user->forceFill(['status' => $nextStatus])->save();
                }
            } catch (\Throwable) {
                $failed[] = [
                    'id' => (int) $user->id,
                    'reason' => 'update_failed',
                ];
                continue;
            }

            $succeeded[] = [
                'id' => (int) $user->id,
                'previous_status' => $previousStatus,
                'next_status' => $nextStatus,
                'status_changed' => $previousStatus !== $nextStatus,
                'previousStatus' => $previousStatus,
                'nextStatus' => $nextStatus,
                'statusChanged' => $previousStatus !== $nextStatus,
            ];
        }

        $log->record($request, 'users.status.batch_update', 'user', null, [
            'ids' => $ids,
            'next_status' => $nextStatus,
            'reason' => $reason !== '' ? $reason : null,
            'succeeded_count' => count($succeeded),
            'failed_count' => count($failed),
        ]);

        return $this->success([
            'succeeded' => $succeeded,
            'failed' => $failed,
            'summary' => [
                'requested' => count($ids),
                'succeeded' => count($succeeded),
                'failed' => count($failed),
            ],
        ]);
    }

    private function formatUser(User $user, bool $withOperationalContext = false): array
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

        $formatted = array_merge($data, [
            'total_recharged_diamonds' => $totalRecharged,
            'total_consumed_diamonds' => $totalConsumed,
            'invited_count' => $invitedCount,
            'totalRechargedDiamonds' => $totalRecharged,
            'totalConsumedDiamonds' => $totalConsumed,
            'invitedCount' => $invitedCount,
        ]);

        if (! $withOperationalContext) {
            return $formatted;
        }

        return array_merge($formatted, $this->userOperationalContext($user));
    }

    private function userOperationalContext(User $user): array
    {
        $inviter = $user->inviter_id
            ? User::query()->select(['id', 'nickname', 'invite_code'])->find($user->inviter_id)
            : null;
        $inviteRelation = InviteRelation::query()
            ->where('invitee_id', $user->id)
            ->latest()
            ->first();
        $recentInvitedUsers = User::query()
            ->select(['id', 'nickname', 'invite_code', 'status', 'created_at'])
            ->where('inviter_id', $user->id)
            ->latest()
            ->limit(10)
            ->get()
            ->map(static fn (User $invitee): array => [
                'id' => $invitee->id,
                'nickname' => $invitee->nickname,
                'invite_code' => $invitee->invite_code,
                'inviteCode' => $invitee->invite_code,
                'status' => $invitee->status,
                'created_at' => $invitee->created_at?->toIso8601String(),
                'createdAt' => $invitee->created_at?->toIso8601String(),
            ])
            ->all();
        $rewardSummary = RewardRecord::query()
            ->selectRaw('type, status, COUNT(*) as records_count, COALESCE(SUM(diamonds), 0) as diamonds_sum')
            ->where('user_id', $user->id)
            ->groupBy('type', 'status')
            ->orderBy('type')
            ->orderBy('status')
            ->get()
            ->map(static fn ($row): array => [
                'type' => $row->type,
                'status' => $row->status,
                'records_count' => (int) $row->records_count,
                'recordsCount' => (int) $row->records_count,
                'diamonds_sum' => (int) $row->diamonds_sum,
                'diamondsSum' => (int) $row->diamonds_sum,
            ])
            ->all();
        $ledgerSummary = DiamondLedger::query()
            ->selectRaw('type, source_type, COUNT(*) as records_count, COALESCE(SUM(amount), 0) as amount_sum')
            ->where('user_id', $user->id)
            ->groupBy('type', 'source_type')
            ->orderBy('type')
            ->orderBy('source_type')
            ->get()
            ->map(static fn ($row): array => [
                'type' => $row->type,
                'source_type' => $row->source_type,
                'sourceType' => $row->source_type,
                'records_count' => (int) $row->records_count,
                'recordsCount' => (int) $row->records_count,
                'amount_sum' => (int) $row->amount_sum,
                'amountSum' => (int) $row->amount_sum,
            ])
            ->all();
        $recentRewards = RewardRecord::query()
            ->where('user_id', $user->id)
            ->latest()
            ->limit(10)
            ->get()
            ->map(static fn (RewardRecord $record): array => [
                'id' => $record->id,
                'type' => $record->type,
                'diamonds' => $record->diamonds,
                'status' => $record->status,
                'source_type' => $record->source_type,
                'sourceType' => $record->source_type,
                'source_id' => $record->source_id,
                'sourceId' => $record->source_id,
                'claimed_at' => $record->claimed_at?->toIso8601String(),
                'claimedAt' => $record->claimed_at?->toIso8601String(),
                'created_at' => $record->created_at?->toIso8601String(),
                'createdAt' => $record->created_at?->toIso8601String(),
            ])
            ->all();
        $recentLedgers = DiamondLedger::query()
            ->where('user_id', $user->id)
            ->latest()
            ->limit(10)
            ->get()
            ->map(static fn (DiamondLedger $ledger): array => [
                'id' => $ledger->id,
                'type' => $ledger->type,
                'amount' => $ledger->amount,
                'balance_before' => $ledger->balance_before,
                'balanceBefore' => $ledger->balance_before,
                'balance_after' => $ledger->balance_after,
                'balanceAfter' => $ledger->balance_after,
                'source_type' => $ledger->source_type,
                'sourceType' => $ledger->source_type,
                'source_id' => $ledger->source_id,
                'sourceId' => $ledger->source_id,
                'remark' => $ledger->remark,
                'created_at' => $ledger->created_at?->toIso8601String(),
                'createdAt' => $ledger->created_at?->toIso8601String(),
            ])
            ->all();

        $context = [
            'inviter' => $inviter ? [
                'id' => $inviter->id,
                'nickname' => $inviter->nickname,
                'invite_code' => $inviter->invite_code,
                'inviteCode' => $inviter->invite_code,
            ] : null,
            'invite_relation' => $inviteRelation ? [
                'id' => $inviteRelation->id,
                'inviter_id' => $inviteRelation->inviter_id,
                'inviterId' => $inviteRelation->inviter_id,
                'invitee_id' => $inviteRelation->invitee_id,
                'inviteeId' => $inviteRelation->invitee_id,
                'status' => $inviteRelation->status,
                'rewarded_at' => $inviteRelation->rewarded_at?->toIso8601String(),
                'rewardedAt' => $inviteRelation->rewarded_at?->toIso8601String(),
                'created_at' => $inviteRelation->created_at?->toIso8601String(),
                'createdAt' => $inviteRelation->created_at?->toIso8601String(),
            ] : null,
            'recent_invited_users' => $recentInvitedUsers,
            'reward_summary' => $rewardSummary,
            'ledger_summary' => $ledgerSummary,
            'recent_reward_records' => $recentRewards,
            'recent_diamond_ledgers' => $recentLedgers,
        ];

        return array_merge($context, [
            'inviteRelation' => $context['invite_relation'],
            'recentInvitedUsers' => $recentInvitedUsers,
            'rewardSummary' => $rewardSummary,
            'ledgerSummary' => $ledgerSummary,
            'recentRewardRecords' => $recentRewards,
            'recentDiamondLedgers' => $recentLedgers,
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

                if (ctype_digit($keyword)) {
                    $inner->orWhere('id', (int) $keyword);
                }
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

