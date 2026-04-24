<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\WechatAuthService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateUser
{
    public function __construct(private readonly WechatAuthService $auth)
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

        $request->setUserResolver(static fn () => $session['user']);
        $request->attributes->set(WechatAuthService::REQUEST_ACCESS_TOKEN, $session['token']);
        $request->attributes->set(WechatAuthService::REQUEST_PLAIN_TOKEN, $session['plainToken']);

        return $next($request);
    }
}
