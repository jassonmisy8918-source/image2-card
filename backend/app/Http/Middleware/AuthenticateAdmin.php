<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\AdminAuthService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateAdmin
{
    public function __construct(private readonly AdminAuthService $auth)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $session = $this->auth->authenticateRequest($request);

        if ($session === null) {
            return response()->json([
                'code' => 401,
                'message' => 'Unauthenticated.',
                'data' => [],
            ], 401);
        }

        $request->attributes->set(AdminAuthService::REQUEST_ADMIN_USER, $session['admin']);
        $request->attributes->set(AdminAuthService::REQUEST_ACCESS_TOKEN, $session['token']);
        $request->attributes->set(AdminAuthService::REQUEST_PLAIN_TOKEN, $session['plainToken']);

        return $next($request);
    }
}
