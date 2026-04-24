<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AdminAccessToken;
use App\Models\AdminUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class AdminAuthService
{
    public const REQUEST_ADMIN_USER = 'admin_auth.admin_user';
    public const REQUEST_ACCESS_TOKEN = 'admin_auth.access_token';
    public const REQUEST_PLAIN_TOKEN = 'admin_auth.plain_token';

    public function login(string $email, string $password): array
    {
        $admin = AdminUser::query()
            ->where('email', $email)
            ->where('status', 'active')
            ->first();

        if ($admin === null || ! Hash::check($password, (string) $admin->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (Hash::needsRehash((string) $admin->password)) {
            $admin->forceFill(['password' => $password])->save();
        }

        $plainToken = $this->generatePlainToken();

        $token = $admin->accessTokens()->create([
            'token_hash' => $this->hashToken($plainToken),
            'expires_at' => now()->addMinutes($this->tokenTtlMinutes()),
        ]);

        $admin->forceFill(['last_login_at' => now()])->save();

        return $this->buildSessionPayload($admin->fresh(), $token, $plainToken);
    }

    public function authenticateRequest(Request $request): ?array
    {
        $plainToken = $request->bearerToken();

        if (! is_string($plainToken) || $plainToken === '') {
            return null;
        }

        $token = AdminAccessToken::query()
            ->with('adminUser')
            ->where('token_hash', $this->hashToken($plainToken))
            ->whereNull('revoked_at')
            ->where(static function ($query): void {
                $query->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->first();

        if ($token === null) {
            return null;
        }

        $admin = $token->adminUser;

        if ($admin === null || $admin->trashed() || $admin->status !== 'active') {
            return null;
        }

        $token->forceFill(['last_used_at' => now()])->save();

        return [
            'admin' => $admin,
            'token' => $token,
            'plainToken' => $plainToken,
        ];
    }

    public function currentSession(Request $request): array
    {
        return $this->buildSessionPayload(
            $this->authenticatedAdmin($request),
            $this->authenticatedToken($request),
            $this->authenticatedPlainToken($request),
        );
    }

    public function logout(Request $request): void
    {
        $token = $this->authenticatedToken($request);

        if ($token->revoked_at === null) {
            $token->forceFill(['revoked_at' => now()])->save();
        }
    }

    public function authenticatedAdmin(Request $request): AdminUser
    {
        $admin = $request->attributes->get(self::REQUEST_ADMIN_USER);

        if (! $admin instanceof AdminUser) {
            throw new RuntimeException('Authenticated admin user missing from request.');
        }

        return $admin;
    }

    public function authenticatedToken(Request $request): AdminAccessToken
    {
        $token = $request->attributes->get(self::REQUEST_ACCESS_TOKEN);

        if (! $token instanceof AdminAccessToken) {
            throw new RuntimeException('Authenticated admin token missing from request.');
        }

        return $token;
    }

    public function authenticatedPlainToken(Request $request): string
    {
        $plainToken = $request->attributes->get(self::REQUEST_PLAIN_TOKEN);

        if (! is_string($plainToken) || $plainToken === '') {
            throw new RuntimeException('Authenticated admin bearer token missing from request.');
        }

        return $plainToken;
    }

    private function buildSessionPayload(AdminUser $admin, AdminAccessToken $token, string $plainToken): array
    {
        return [
            'token' => $plainToken,
            'accessToken' => $plainToken,
            'expiresAt' => $token->expires_at?->toIso8601String(),
            'admin' => [
                'id' => $admin->getKey(),
                'name' => $admin->name,
                'email' => $admin->email,
                'roles' => $admin->roles ?? [],
                'status' => $admin->status,
            ],
        ];
    }

    private function tokenTtlMinutes(): int
    {
        return max(1, (int) config('auth.admin_token_ttl_minutes', 10080));
    }

    private function generatePlainToken(): string
    {
        return Str::uuid()->toString() . '|' . Str::random(40);
    }

    private function hashToken(string $plainToken): string
    {
        return hash('sha256', $plainToken);
    }
}
