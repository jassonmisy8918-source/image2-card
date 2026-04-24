<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DiamondLedger;

class AdminLedgerController extends Controller
{
    public function index(): array
    {
        return $this->success(DiamondLedger::query()->latest()->paginate(50)->toArray());
    }
}

