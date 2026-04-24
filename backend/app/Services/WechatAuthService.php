<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use App\Models\UserAccessToken;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class WechatAuthService
{
    public const REQUEST_ACCESS_TOKEN = 'miniapp_auth.access_token';
    public const REQUEST_PLAIN_TOKEN = 'miniapp_auth.plain_token';

    public function loginWithCode(string $code, ?string $inviteCode = null): array
    {
        $wechatSession = $this->resolveWechatSession($code);
        $user = $this->firstOrCreateUser($wechatSession, $inviteCode);
        $plainToken = $this->generatePlainToken();
        $token = $user->accessTokens()->create([
            'token_hash' => $this->hashToken($plainToken),
            'expires_at' => now()->addMinutes($this->tokenTtlMinutes()),
        ]);

        $user->forceFill(['last_login_at' => now()])->save();

        return $this->buildSessionPayload($user->fresh(), $token, $plainToken);
    }

    public function authenticateRequest(Request $request): ?array
    {
        $plainToken = $request->bearerToken();

        if (! is_string($plainToken) || $plainToken === '') {
            return null;
        }

        $token = UserAccessToken::query()
            ->with('user')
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

        $user = $token->user;

        if ($user === null || $user->trashed() || $user->status !== 'active') {
            return null;
        }

        $token->forceFill(['last_used_at' => now()])->save();

        return [
            'user' => $user,
            'token' => $token,
            'plainToken' => $plainToken,
        ];
    }

    private function firstOrCreateUser(array $wechatSession, ?string $inviteCode): User
    {
        $user = User::query()->firstOrCreate(
            ['openid' => $wechatSession['openid']],
            [
                'unionid' => $wechatSession['unionid'] ?? null,
                'nickname' => null,
                'avatar_url' => null,
                'diamond_balance' => 0,
                'invite_code' => $this->generateInviteCode(),
                'inviter_id' => $this->resolveInviterId($inviteCode),
                'status' => 'active',
            ],
        );

        if (($wechatSession['unionid'] ?? null) && $user->unionid === null) {
            $user->forceFill(['unionid' => $wechatSession['unionid']])->save();
        }

        return $user;
    }

    private function resolveWechatSession(string $code): array
    {
        return [
            'openid' => 'mock_' . hash('sha256', $code),
            'unionid' => null,
        ];
    }

    private function resolveInviterId(?string $inviteCode): ?int
    {
        if (! is_string($inviteCode) || $inviteCode === '') {
            return null;
        }

        $inviter = User::query()->where('invite_code', $inviteCode)->first();

        return $inviter?->id;
    }

    private function buildSessionPayload(User $user, UserAccessToken $token, string $plainToken): array
    {
        return [
            'token' => $plainToken,
            'accessToken' => $plainToken,
            'sessionToken' => $plainToken,
            'expiresAt' => $token->expires_at?->toIso8601String(),
            'user' => [
                'id' => $user->getKey(),
                'nickname' => $user->nickname,
                'avatar_url' => $user->avatar_url,
                'diamond_balance' => (int) $user->diamond_balance,
                'invite_code' => $user->invite_code,
                'status' => $user->status,
            ],
        ];
    }

    private function tokenTtlMinutes(): int
    {
        return max(1, (int) config('auth.user_token_ttl_minutes', 43200));
    }

    private function generatePlainToken(): string
    {
        return Str::uuid()->toString() . '|' . Str::random(40);
    }

    private function hashToken(string $plainToken): string
    {
        return hash('sha256', $plainToken);
    }

    private function generateInviteCode(): string
    {
        do {
            $code = Str::upper(Str::random(8));
        } while (User::query()->where('invite_code', $code)->exists());

        return $code;
    }
}
