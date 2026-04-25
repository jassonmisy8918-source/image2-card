<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\InviteRelation;
use App\Models\User;
use App\Models\UserAccessToken;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class WechatAuthService
{
    public const REQUEST_ACCESS_TOKEN = 'miniapp_auth.access_token';
    public const REQUEST_PLAIN_TOKEN = 'miniapp_auth.plain_token';

    public function __construct(
        private readonly ConfigService $config,
        private readonly RewardService $rewards,
        private readonly InviteService $invites,
    ) {
    }

    public function loginWithCode(string $code, ?string $inviteCode = null): array
    {
        $wechatSession = $this->resolveWechatSession($code);
        $user = DB::transaction(function () use ($wechatSession, $inviteCode): User {
            return $this->firstOrCreateUser($wechatSession, $inviteCode);
        });

        $plainToken = $this->generatePlainToken();
        $token = $user->accessTokens()->create([
            'token_hash' => $this->hashToken($plainToken),
            'expires_at' => now()->addMinutes($this->tokenTtlMinutes()),
        ]);

        $user->forceFill(['last_login_at' => now()])->save();

        return $this->buildSessionPayload($user->refresh(), $token, $plainToken);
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
        $user = User::query()->where('openid', $wechatSession['openid'])->first();

        if ($user !== null) {
            if (($wechatSession['unionid'] ?? null) && $user->unionid === null) {
                $user->forceFill(['unionid' => $wechatSession['unionid']])->save();
            }

            return $user;
        }

        $inviterId = $this->resolveInviterId($inviteCode);
        $user = User::query()->create([
            'openid' => $wechatSession['openid'],
            'unionid' => $wechatSession['unionid'] ?? null,
            'nickname' => null,
            'avatar_url' => null,
            'diamond_balance' => 0,
            'invite_code' => $this->generateInviteCode(),
            'inviter_id' => $inviterId,
            'status' => 'active',
        ]);

        $this->rewards->grantByRule($user, 'registration', [
            'source_type' => 'user',
            'source_id' => (int) $user->id,
        ]);

        if ($inviterId !== null) {
            InviteRelation::query()->firstOrCreate(
                ['invitee_id' => $user->id],
                [
                    'inviter_id' => $inviterId,
                    'status' => 'bound',
                ],
            );
            $this->invites->grantInviteReward($user);
        }

        return $user;
    }

    private function resolveWechatSession(string $code): array
    {
        $credentials = $this->config->wechatMiniappCredentials();

        if ($this->shouldUseMockLogin($credentials, $code)) {
            return [
                'openid' => 'mock_' . hash('sha256', $code),
                'unionid' => null,
            ];
        }

        if (! $credentials['is_enabled'] || $credentials['app_id'] === '' || $credentials['app_secret'] === '') {
            throw new RuntimeException('Wechat miniapp login config is missing or disabled.');
        }

        $response = Http::timeout(8)->retry(1, 200)->get('https://api.weixin.qq.com/sns/jscode2session', [
            'appid' => $credentials['app_id'],
            'secret' => $credentials['app_secret'],
            'js_code' => $code,
            'grant_type' => 'authorization_code',
        ]);

        $payload = $response->json();
        if (! is_array($payload)) {
            throw new RuntimeException('Wechat jscode2session returned invalid JSON.');
        }

        $errorCode = (int) ($payload['errcode'] ?? 0);
        if ($errorCode !== 0) {
            throw new RuntimeException(sprintf(
                'Wechat jscode2session failed: %d %s',
                $errorCode,
                (string) ($payload['errmsg'] ?? 'unknown error'),
            ));
        }

        if (! is_string($payload['openid'] ?? null) || $payload['openid'] === '') {
            throw new RuntimeException('Wechat jscode2session response missing openid.');
        }

        return [
            'openid' => $payload['openid'],
            'unionid' => is_string($payload['unionid'] ?? null) ? $payload['unionid'] : null,
        ];
    }

    private function shouldUseMockLogin(array $credentials, string $code): bool
    {
        if (! $credentials['allow_mock_login']) {
            return false;
        }

        // Admin/config mistakes must not let mock codes bypass WeChat in deployed environments.
        return app()->environment(['local', 'testing']);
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
