<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\InviteService;
use Illuminate\Http\Request;

class InviteController extends Controller
{
    public function info(Request $request, InviteService $invite): array
    {
        return $this->success($invite->info($request->user()));
    }
}

