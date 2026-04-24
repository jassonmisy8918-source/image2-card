<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;

class AdminUserController extends Controller
{
    public function index(): array
    {
        return $this->success(User::query()->latest()->paginate(50)->toArray());
    }
}

