<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\AiProviderConfig;
use App\Models\AdminUser;
use App\Models\Category;
use App\Models\CosConfig;
use App\Models\RewardRule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Tests\TestCase;

class AdminCoreApiTest extends TestCase
{
    use RefreshDatabase;

    private string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();

        $admin = AdminUser::query()->create([
            'name' => 'Backend Admin',
            'email' => 'admin@example.com',
            'password' => 'secret',
            'roles' => ['super_admin'],
            'status' => 'active',
        ]);

        $this->adminToken = (string) $this->postJson('/admin/login', [
            'email' => $admin->email,
            'password' => 'secret',
        ])->assertOk()->json('data.token');
    }

    public function test_category_depth_is_limited_to_two_levels(): void
    {
        $rootResponse = $this->withAdminToken()->postJson('/admin/categories', [
            'name' => 'Portrait',
            'level' => 1,
            'is_enabled' => true,
        ]);
        $rootResponse->assertOk();

        $root = Category::query()->where('name', 'Portrait')->firstOrFail();

        $childResponse = $this->withAdminToken()->postJson('/admin/categories', [
            'parent_id' => $root->id,
            'name' => 'Business Portrait',
            'level' => 2,
            'is_enabled' => true,
        ]);
        $childResponse->assertOk();

        $child = Category::query()->where('name', 'Business Portrait')->firstOrFail();

        $this->withAdminToken()->postJson('/admin/categories', [
            'parent_id' => $child->id,
            'name' => 'Forbidden Third Level',
            'level' => 2,
            'is_enabled' => true,
        ])->assertStatus(422);
    }

    public function test_ai_provider_config_encrypts_and_masks_api_key(): void
    {
        $response = $this->withAdminToken()->putJson('/admin/configs/ai-provider', [
            'name' => 'default',
            'base_url' => 'https://api.openai.com',
            'api_key' => 'sk-test-secret',
            'model' => 'gpt-image-1',
            'endpoint_path' => '/v1/images/generations',
            'timeout_seconds' => 60,
            'retry_times' => 1,
            'is_enabled' => true,
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.config.has_api_key', true)
            ->assertJsonMissing(['api_key' => 'sk-test-secret'])
            ->assertJsonMissing(['api_key_encrypted']);

        $config = AiProviderConfig::query()->firstOrFail();
        $this->assertNotSame('sk-test-secret', $config->api_key_encrypted);
        $this->assertSame('sk-test-secret', Crypt::decryptString($config->api_key_encrypted));
    }

    public function test_cos_config_encrypts_and_masks_secret_key(): void
    {
        $response = $this->withAdminToken()->putJson('/admin/configs/cos', [
            'secret_id' => 'AKIDEXAMPLE',
            'secret_key' => 'cos-secret',
            'bucket' => 'images-1250000000',
            'region' => 'ap-guangzhou',
            'cdn_domain' => 'https://cdn.example.com',
            'upload_dir' => 'uploads',
            'is_enabled' => true,
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.config.has_secret_key', true)
            ->assertJsonMissing(['secret_key' => 'cos-secret'])
            ->assertJsonMissing(['secret_key_encrypted']);

        $config = CosConfig::query()->firstOrFail();
        $this->assertSame('cos-secret', Crypt::decryptString($config->secret_key_encrypted));
    }

    public function test_reward_rule_update_persists_conditions_and_limits(): void
    {
        $response = $this->withAdminToken()->putJson('/admin/reward-rules/registration', [
            'is_enabled' => true,
            'diamonds' => 10,
            'trigger_conditions' => ['once' => true],
            'claim_limits' => ['per_user' => 1],
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.rule.type', 'registration')
            ->assertJsonPath('data.rule.diamonds', 10);

        $rule = RewardRule::query()->where('type', 'registration')->firstOrFail();
        $this->assertTrue($rule->is_enabled);
        $this->assertSame(['once' => true], $rule->trigger_conditions);
        $this->assertSame(['per_user' => 1], $rule->claim_limits);
    }

    private function withAdminToken(): self
    {
        return $this->withToken($this->adminToken);
    }
}
