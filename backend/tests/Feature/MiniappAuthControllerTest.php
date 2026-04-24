<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserAccessToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MiniappAuthControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_wechat_login_creates_user_and_issues_bearer_token(): void
    {
        $response = $this->postJson('/api/wechat/login', [
            'code' => 'wx-login-code',
        ]);

        $token = $response->json('data.sessionToken');

        $response
            ->assertOk()
            ->assertJsonPath('data.token', $token)
            ->assertJsonPath('data.accessToken', $token)
            ->assertJsonPath('data.user.diamond_balance', 0)
            ->assertJsonPath('data.user.status', 'active')
            ->assertJsonMissing(['openid']);

        $this->assertIsString($token);
        $this->assertNotSame('', $token);
        $this->assertIsString($response->json('data.expiresAt'));

        $user = User::query()->firstOrFail();
        $this->assertSame(0, $user->diamond_balance);
        $this->assertNotNull($user->last_login_at);
        $this->assertNotSame('', $user->invite_code);

        $storedToken = UserAccessToken::query()->firstOrFail();
        $this->assertSame($user->id, $storedToken->user_id);
        $this->assertNotSame($token, $storedToken->token_hash);
    }

    public function test_protected_miniapp_routes_require_valid_token(): void
    {
        $this->getJson('/api/me/balance')
            ->assertStatus(401)
            ->assertExactJson([
                'code' => 401,
                'message' => 'Unauthenticated.',
                'data' => [],
            ]);
    }

    public function test_balance_uses_authenticated_user(): void
    {
        $token = $this->loginAndGetToken('balance-code');
        $user = User::query()->firstOrFail();
        $user->forceFill(['diamond_balance' => 123])->save();

        $this->withToken($token)->getJson('/api/me/balance')
            ->assertOk()
            ->assertJsonPath('data.diamonds', 123);

        $this->assertNotNull(UserAccessToken::query()->firstOrFail()->last_used_at);
    }

    public function test_wechat_login_reuses_user_for_same_code(): void
    {
        $firstToken = $this->loginAndGetToken('same-code');
        $secondToken = $this->loginAndGetToken('same-code');

        $this->assertNotSame($firstToken, $secondToken);
        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseCount('user_access_tokens', 2);
    }

    private function loginAndGetToken(string $code): string
    {
        $response = $this->postJson('/api/wechat/login', [
            'code' => $code,
        ])->assertOk();

        return (string) $response->json('data.sessionToken');
    }
}
