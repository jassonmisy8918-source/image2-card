<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DiamondLedger;
use App\Support\ApiContract;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminLedgerController extends Controller
{
    public function index(Request $request): array
    {
        $query = DiamondLedger::query();

        if ($request->filled('user_id')) {
            $query->where('user_id', (int) $request->query('user_id'));
        }

        if ($request->filled('type')) {
            $query->where('type', (string) $request->query('type'));
        }

        if ($request->filled('source_type')) {
            $query->where('source_type', (string) $request->query('source_type'));
        }

        if ($request->filled('source_id')) {
            $query->where('source_id', (int) $request->query('source_id'));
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
            ->through(fn (DiamondLedger $ledger): array => $this->formatLedger($ledger))
            ->toArray());
    }

    public function export(Request $request): StreamedResponse
    {
        $query = DiamondLedger::query();

        if ($request->filled('user_id')) {
            $query->where('user_id', (int) $request->query('user_id'));
        }

        if ($request->filled('type')) {
            $query->where('type', (string) $request->query('type'));
        }

        if ($request->filled('source_type')) {
            $query->where('source_type', (string) $request->query('source_type'));
        }

        if ($request->filled('source_id')) {
            $query->where('source_id', (int) $request->query('source_id'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        $rows = $query
            ->latest()
            ->limit(5000)
            ->get()
            ->map(function (DiamondLedger $ledger): array {
                $data = $this->formatLedger($ledger);

                return [
                    'id' => $data['id'] ?? '',
                    'user_id' => $data['user_id'] ?? '',
                    'type' => $data['type'] ?? '',
                    'amount' => $data['amount'] ?? '',
                    'balance_before' => $data['balance_before'] ?? '',
                    'balance_after' => $data['balance_after'] ?? '',
                    'source_type' => $data['source_type'] ?? '',
                    'source_id' => $data['source_id'] ?? '',
                    'remark' => $data['remark'] ?? '',
                    'created_at' => $data['created_at'] ?? '',
                ];
            });

        return $this->csvDownload('diamond-ledgers-' . now()->format('YmdHis') . '.csv', [
            'ID',
            '用户ID',
            '收支类型',
            '变动钻石',
            '变动前余额',
            '变动后余额',
            '来源类型',
            '来源ID',
            '备注',
            '创建时间',
        ], $rows);
    }

    private function formatLedger(DiamondLedger $ledger): array
    {
        return array_merge(ApiContract::diamondLedger($ledger), [
            'operator_id' => null,
            'operatorId' => null,
        ]);
    }

}

