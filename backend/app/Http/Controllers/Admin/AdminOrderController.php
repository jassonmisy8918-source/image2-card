<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentOrder;

class AdminOrderController extends Controller
{
    public function index(): array
    {
        return $this->success(PaymentOrder::query()->latest()->paginate(50)->toArray());
    }
}

