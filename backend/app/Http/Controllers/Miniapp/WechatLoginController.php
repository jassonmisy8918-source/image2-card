<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\WechatAuthService;
use Illuminate\Http\Request;

class WechatLoginController extends Controller
{
    public function login(Request $request, WechatAuthService $auth): array
    {
        $data = $request->validate([
            'code' => ['required', 'string'],
            'invite_code' => ['nullable', 'string'],
        ]);

        return $this->success($auth->loginWithCode($data['code'], $data['invite_code'] ?? null));
    }
}

