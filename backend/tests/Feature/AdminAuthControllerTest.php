<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\AdminAccessToken;
use App\Models\AdminUser;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAuthControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_issues_token_for_valid_credentials(): void
    {
        $admin = $this->createAdmin();

        $response = $this->postJson('/admin/login', [
            'email' => $admin->email,
            'password' => 'secret',
        ]);

        $token = $response->json('data.token');

        $response
            ->assertOk()
            ->assertJsonPath('data.accessToken', $token)
            ->assertJsonPath('data.admin.id', $admin->id)
            ->assertJsonPath('data.admin.name', $admin->name)
            ->assertJsonPath('data.admin.email', $admin->email)
            ->assertJsonPath('data.admin.roles.0', 'super_admin')
            ->assertJsonMissing(['password' => 'secret']);

        $this->assertIsString($token);
        $this->assertNotSame('', $token);
        $this->assertIsString($response->json('data.expiresAt'));

        $storedToken = AdminAccessToken::query()->firstOrFail();
        $this->assertSame($admin->id, $storedToken->admin_user_id);
        $this->assertNotSame($token, $storedToken->token_hash);
        $this->assertNotNull($admin->fresh()->last_login_at);
    }

    public function test_login_rejects_invalid_credentials(): void
    {
        $admin = $this->createAdmin();

        $this->postJson('/admin/login', [
            'email' => $admin->email,
            'password' => 'wrong-secret',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        $this->assertDatabaseCount('admin_access_tokens', 0);
    }

    public function test_me_requires_valid_bearer_token(): void
    {
        $this->getJson('/admin/me')
            ->assertStatus(401)
            ->assertExactJson([
                'code' => 401,
                'message' => 'Unauthenticated.',
                'data' => [],
            ]);
    }

    public function test_logout_requires_valid_bearer_token(): void
    {
        $this->postJson('/admin/logout')
            ->assertStatus(401)
            ->assertExactJson([
                'code' => 401,
                'message' => 'Unauthenticated.',
                'data' => [],
            ]);
    }

    public function test_me_returns_current_admin_for_valid_token(): void
    {
        $admin = $this->createAdmin();
        $token = $this->loginAndGetToken($admin);

        $response = $this->withToken($token)->getJson('/admin/me');

        $response
            ->assertOk()
            ->assertJsonPath('data.token', $token)
            ->assertJsonPath('data.accessToken', $token)
            ->assertJsonPath('data.admin.id', $admin->id)
            ->assertJsonPath('data.admin.name', $admin->name)
            ->assertJsonPath('data.admin.email', $admin->email)
            ->assertJsonPath('data.admin.status', 'active');

        $this->assertArrayNotHasKey('password', $response->json('data.admin'));
        $this->assertNotNull(AdminAccessToken::query()->firstOrFail()->last_used_at);
    }

    public function test_logout_revokes_current_token(): void
    {
        $admin = $this->createAdmin();
        $token = $this->loginAndGetToken($admin);

        $this->withToken($token)->postJson('/admin/logout')
            ->assertOk()
            ->assertExactJson([
                'code' => 0,
                'message' => 'ok',
                'data' => [],
            ]);

        $this->getJson('/admin/me', ['Authorization' => 'Bearer ' . $token])
            ->assertStatus(401);

        $this->assertNotNull(AdminAccessToken::query()->firstOrFail()->revoked_at);
    }

    private function createAdmin(): AdminUser
    {
        return AdminUser::query()->create([
            'name' => 'Backend Admin',
            'email' => 'admin@example.com',
            'password' => 'secret',
            'roles' => ['super_admin'],
            'status' => 'active',
        ]);
    }

    private function loginAndGetToken(AdminUser $admin): string
    {
        $response = $this->postJson('/admin/login', [
            'email' => $admin->email,
            'password' => 'secret',
        ])->assertOk();

        return (string) $response->json('data.token');
    }
}
