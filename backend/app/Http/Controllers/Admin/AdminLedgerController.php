<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DiamondLedger;
use Illuminate\Http\Request;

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

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        return $this->success($query
            ->latest()
            ->paginate(50)
            ->through(fn (DiamondLedger $ledger): array => $this->formatLedger($ledger))
            ->toArray());
    }

    private function formatLedger(DiamondLedger $ledger): array
    {
        return array_merge($ledger->toArray(), [
            'operator_id' => null,
            'operatorId' => null,
        ]);
    }
}

