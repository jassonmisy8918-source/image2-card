<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AdminAuthService;
use Illuminate\Http\Request;

class AdminAuthController extends Controller
{
    public function login(Request $request, AdminAuthService $auth): array
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        return $this->success($auth->login($data['email'], $data['password']));
    }

    public function me(Request $request, AdminAuthService $auth): array
    {
        return $this->success($auth->currentSession($request));
    }

    public function logout(Request $request, AdminAuthService $auth): array
    {
        $auth->logout($request);

        return $this->success();
    }
}
