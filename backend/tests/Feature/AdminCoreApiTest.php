<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\AiProviderConfig;
use App\Models\Category;
use App\Models\CosConfig;
use App\Models\ImageType;
use App\Models\RewardRule;
use App\Models\SystemConfig;
use App\Models\WechatPayConfig;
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

    public function test_category_with_children_cannot_be_reparented_as_child(): void
    {
        $root = Category::query()->create([
            'name' => 'Portrait',
            'level' => 1,
            'sort_order' => 1,
            'is_enabled' => true,
        ]);
        $targetParent = Category::query()->create([
            'name' => 'Marketing',
            'level' => 1,
            'sort_order' => 2,
            'is_enabled' => true,
        ]);
        Category::query()->create([
            'parent_id' => $root->id,
            'name' => 'Business Portrait',
            'level' => 2,
            'sort_order' => 1,
            'is_enabled' => true,
        ]);

        $this->withAdminToken()->putJson("/admin/categories/{$root->id}", [
            'parent_id' => $targetParent->id,
            'name' => 'Portrait',
            'sort_order' => 1,
            'is_enabled' => true,
        ])->assertStatus(422)->assertJsonValidationErrors(['parent_id']);

        $root->refresh();
        $this->assertNull($root->parent_id);
        $this->assertSame(1, $root->level);
    }

    public function test_admin_catalog_edit_contract_updates_category_and_image_type(): void
    {
        $category = Category::query()->create([
            'name' => 'Portrait',
            'level' => 1,
            'sort_order' => 1,
            'is_enabled' => true,
        ]);
        $replacementCategory = Category::query()->create([
            'name' => 'Document',
            'level' => 1,
            'sort_order' => 2,
            'is_enabled' => true,
        ]);

        $this->withAdminToken()->putJson("/admin/categories/{$category->id}", [
            'parent_id' => null,
            'name' => 'Avatar',
            'slug' => 'avatar',
            'cover_url' => 'https://cdn.example.com/avatar.png',
            'sort_order' => 7,
            'is_enabled' => false,
        ])->assertOk()
            ->assertJsonPath('data.category.name', 'Avatar')
            ->assertJsonPath('data.category.slug', 'avatar')
            ->assertJsonPath('data.category.level', 1)
            ->assertJsonPath('data.category.is_enabled', false);

        $category->refresh();
        $this->assertSame('Avatar', $category->name);
        $this->assertSame('avatar', $category->slug);
        $this->assertFalse($category->is_enabled);

        $imageType = ImageType::query()->create([
            'category_id' => $category->id,
            'name' => 'Old Template',
            'slug' => 'old-template',
            'price_diamonds' => 1,
            'prompt_template' => 'old prompt',
            'output_params' => ['size' => '512x512'],
            'sort_order' => 1,
            'is_enabled' => true,
        ]);

        $this->withAdminToken()->putJson("/admin/image-types/{$imageType->id}", [
            'category_id' => $replacementCategory->id,
            'name' => 'ID Photo',
            'slug' => 'id-photo',
            'example_image_url' => 'https://cdn.example.com/id-photo.png',
            'description' => 'Document photo template',
            'price_diamonds' => 12,
            'prompt_template' => 'Generate an ID photo.',
            'output_params' => ['size' => '1024x1024', 'n' => 1],
            'sort_order' => 3,
            'is_enabled' => false,
        ])->assertOk()
            ->assertJsonPath('data.image_type.category_id', $replacementCategory->id)
            ->assertJsonPath('data.image_type.name', 'ID Photo')
            ->assertJsonPath('data.image_type.output_params.size', '1024x1024')
            ->assertJsonPath('data.image_type.is_enabled', false);

        $imageType->refresh();
        $this->assertSame($replacementCategory->id, $imageType->category_id);
        $this->assertSame(12, $imageType->price_diamonds);
        $this->assertSame(['size' => '1024x1024', 'n' => 1], $imageType->output_params);
        $this->assertFalse($imageType->is_enabled);
    }

    public function test_image_type_output_params_must_be_json_object_or_array(): void
    {
        $category = Category::query()->create([
            'name' => 'Portrait',
            'level' => 1,
            'is_enabled' => true,
        ]);

        $basePayload = [
            'category_id' => $category->id,
            'name' => 'Avatar Template',
            'price_diamonds' => 3,
            'prompt_template' => 'Generate avatar.',
            'is_enabled' => true,
        ];

        $this->withAdminToken()->postJson('/admin/image-types', $basePayload + [
            'output_params' => '1',
        ])->assertStatus(422)->assertJsonValidationErrors(['output_params']);

        $this->withAdminToken()->postJson('/admin/image-types', $basePayload + [
            'output_params' => 1,
        ])->assertStatus(422)->assertJsonValidationErrors(['output_params']);

        $this->withAdminToken()->postJson('/admin/image-types', $basePayload + [
            'output_params' => '{"size":"1024x1024"}',
        ])->assertOk()
            ->assertJsonPath('data.image_type.output_params.size', '1024x1024');
    }

    public function test_ai_provider_config_encrypts_masks_and_preserves_empty_api_key(): void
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
            ->assertJsonMissing(['api_key' => 'sk-test-secret']);
        $this->assertArrayNotHasKey('api_key_encrypted', $response->json('data.config'));

        $config = AiProviderConfig::query()->firstOrFail();
        $this->assertNotSame('sk-test-secret', $config->api_key_encrypted);
        $this->assertSame('sk-test-secret', Crypt::decryptString($config->api_key_encrypted));

        $getResponse = $this->withAdminToken()->getJson('/admin/configs/ai-provider');
        $getResponse
            ->assertOk()
            ->assertJsonPath('data.config.has_api_key', true);
        $this->assertArrayNotHasKey('api_key_encrypted', $getResponse->json('data.config'));

        $this->withAdminToken()->putJson('/admin/configs/ai-provider', [
            'name' => 'default',
            'base_url' => 'https://api.openai.com',
            'api_key' => '',
            'model' => 'gpt-image-1',
            'endpoint_path' => '/v1/images/generations',
            'timeout_seconds' => 90,
            'retry_times' => 2,
            'is_enabled' => true,
        ])->assertOk()->assertJsonPath('data.config.has_api_key', true);

        $config->refresh();
        $this->assertSame('sk-test-secret', Crypt::decryptString($config->api_key_encrypted));
        $this->assertSame(90, $config->timeout_seconds);
    }

    public function test_cos_config_encrypts_masks_and_preserves_empty_secret_key(): void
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
            ->assertJsonMissing(['secret_key' => 'cos-secret']);
        $this->assertArrayNotHasKey('secret_key_encrypted', $response->json('data.config'));

        $config = CosConfig::query()->firstOrFail();
        $this->assertSame('cos-secret', Crypt::decryptString($config->secret_key_encrypted));

        $getResponse = $this->withAdminToken()->getJson('/admin/configs/cos');
        $getResponse
            ->assertOk()
            ->assertJsonPath('data.config.has_secret_key', true);
        $this->assertArrayNotHasKey('secret_key_encrypted', $getResponse->json('data.config'));

        $this->withAdminToken()->putJson('/admin/configs/cos', [
            'secret_id' => 'AKIDEXAMPLE',
            'secret_key' => '',
            'bucket' => 'images-1250000000',
            'region' => 'ap-shanghai',
            'cdn_domain' => 'https://cdn.example.com',
            'upload_dir' => 'generated',
            'is_enabled' => true,
        ])->assertOk()->assertJsonPath('data.config.has_secret_key', true);

        $config->refresh();
        $this->assertSame('cos-secret', Crypt::decryptString($config->secret_key_encrypted));
        $this->assertSame('ap-shanghai', $config->region);
        $this->assertSame('generated', $config->upload_dir);
    }

    public function test_wechat_miniapp_config_encrypts_masks_and_preserves_empty_app_secret(): void
    {
        $response = $this->withAdminToken()->putJson('/admin/configs/wechat-miniapp', [
            'app_id' => 'wx1234567890abcdef',
            'app_secret' => 'miniapp-secret',
            'is_enabled' => true,
            'allow_mock_login' => false,
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.config.app_id', 'wx1234567890abcdef')
            ->assertJsonPath('data.config.has_app_secret', true)
            ->assertJsonMissing(['app_secret' => 'miniapp-secret']);

        $record = SystemConfig::query()
            ->where('config_group', 'wechat')
            ->where('key', 'miniapp_auth')
            ->firstOrFail();
        $this->assertSame('miniapp-secret', Crypt::decryptString($record->value['app_secret_encrypted']));

        $getResponse = $this->withAdminToken()->getJson('/admin/configs/wechat-miniapp');
        $getResponse
            ->assertOk()
            ->assertJsonPath('data.config.has_app_secret', true)
            ->assertJsonMissing(['app_secret' => 'miniapp-secret']);

        $this->withAdminToken()->putJson('/admin/configs/wechat-miniapp', [
            'app_id' => 'wxabcdef1234567890',
            'app_secret' => '',
            'is_enabled' => true,
            'allow_mock_login' => true,
        ])->assertOk()
            ->assertJsonPath('data.config.app_id', 'wxabcdef1234567890')
            ->assertJsonPath('data.config.has_app_secret', true);

        $record->refresh();
        $this->assertSame('miniapp-secret', Crypt::decryptString($record->value['app_secret_encrypted']));
        $this->assertSame('wxabcdef1234567890', $record->value['app_id']);
        $this->assertTrue($record->value['allow_mock_login']);
    }

    public function test_wechat_pay_config_encrypts_masks_and_preserves_empty_api_v3_key(): void
    {
        $response = $this->withAdminToken()->putJson('/admin/configs/wechat-pay', [
            'mch_id' => '1900000001',
            'app_id' => 'wx1234567890abcdef',
            'api_v3_key' => 'wechat-pay-secret',
            'certificate_serial_no' => 'CERT123',
            'private_key_path' => '/secure/apiclient_key.pem',
            'notify_url' => 'https://api.example.com/api/wechat-pay/notify',
            'is_enabled' => true,
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.config.has_api_v3_key', true)
            ->assertJsonMissing(['api_v3_key' => 'wechat-pay-secret']);
        $this->assertArrayNotHasKey('api_v3_key_encrypted', $response->json('data.config'));

        $config = WechatPayConfig::query()->firstOrFail();
        $this->assertSame('wechat-pay-secret', Crypt::decryptString($config->api_v3_key_encrypted));

        $getResponse = $this->withAdminToken()->getJson('/admin/configs/wechat-pay');
        $getResponse
            ->assertOk()
            ->assertJsonPath('data.config.has_api_v3_key', true);
        $this->assertArrayNotHasKey('api_v3_key_encrypted', $getResponse->json('data.config'));

        $this->withAdminToken()->putJson('/admin/configs/wechat-pay', [
            'mch_id' => '1900000001',
            'app_id' => 'wx1234567890abcdef',
            'api_v3_key' => '',
            'certificate_serial_no' => 'CERT456',
            'notify_url' => 'https://api.example.com/api/wechat-pay/notify-v2',
            'is_enabled' => true,
        ])->assertOk()->assertJsonPath('data.config.has_api_v3_key', true);

        $config->refresh();
        $this->assertSame('wechat-pay-secret', Crypt::decryptString($config->api_v3_key_encrypted));
        $this->assertSame('CERT456', $config->certificate_serial_no);
        $this->assertSame('/secure/apiclient_key.pem', $config->private_key_path);
    }

    public function test_wechat_ad_config_can_be_read_after_update(): void
    {
        $this->withAdminToken()->putJson('/admin/configs/wechat-ad', [
            'app_id' => 'wx1234567890abcdef',
            'rewarded_video_ad_unit_id' => 'adunit-123',
            'reward_diamonds' => 8,
            'daily_limit' => 3,
            'is_enabled' => true,
        ])->assertOk()
            ->assertJsonPath('data.config.rewarded_video_ad_unit_id', 'adunit-123')
            ->assertJsonPath('data.config.reward_diamonds', 8);

        $this->withAdminToken()
            ->getJson('/admin/configs/wechat-ad')
            ->assertOk()
            ->assertJsonPath('data.config.app_id', 'wx1234567890abcdef')
            ->assertJsonPath('data.config.daily_limit', 3);
    }

    public function test_miniapp_config_is_admin_managed_public_and_allowlisted(): void
    {
        $response = $this->withAdminToken()->putJson('/admin/configs/miniapp', [
            'config' => [
                'app_name' => '品牌绘图',
                'security_note' => '密钥只保存在后台服务端。',
                'login' => [
                    'title' => '品牌绘图',
                    'button_text' => '微信登录',
                ],
                'home' => [
                    'hero_title' => '后台可配置标题',
                    'hero_cta' => '立即创作',
                ],
                'tabs' => [
                    'home' => '灵感',
                    'profile' => '会员',
                ],
                'recharge' => [
                    'title' => '会员充值',
                    'pay_button_text' => '确认支付',
                ],
                'reward' => [
                    'ad_title' => '广告奖励',
                    'watch_button_text' => '观看领取',
                ],
                'invite' => [
                    'title' => '邀请有礼',
                    'copy_button_text' => '复制分享码',
                ],
                'result' => [
                    'title' => '出图结果',
                    'retry_button_text' => '再次尝试',
                ],
                'records' => [
                    'orders_title' => '支付订单',
                    'empty_text' => '暂时没有数据',
                ],
                'profile' => [
                    'balance_title' => '我的钻石',
                    'menu_wallet' => '账户流水',
                ],
                'features' => [
                    'show_center_create_tab' => false,
                ],
            ],
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.config.app_name', '品牌绘图')
            ->assertJsonPath('data.config.login.subtitle', '微信登录后即可创作头像、写真和证件照。')
            ->assertJsonPath('data.config.home.hero_title', '后台可配置标题')
            ->assertJsonPath('data.config.tabs.home', '灵感')
            ->assertJsonPath('data.config.tabs.category', '分类')
            ->assertJsonPath('data.config.recharge.title', '会员充值')
            ->assertJsonPath('data.config.recharge.payment_method_text', '微信支付')
            ->assertJsonPath('data.config.reward.watch_button_text', '观看领取')
            ->assertJsonPath('data.config.invite.copy_button_text', '复制分享码')
            ->assertJsonPath('data.config.result.retry_button_text', '再次尝试')
            ->assertJsonPath('data.config.records.empty_text', '暂时没有数据')
            ->assertJsonPath('data.config.profile.menu_wallet', '账户流水')
            ->assertJsonPath('data.config.features.show_center_create_tab', false);

        $record = SystemConfig::query()
            ->where('config_group', 'miniapp')
            ->where('key', 'runtime')
            ->firstOrFail();

        $this->assertSame('品牌绘图', $record->value['app_name']);
        $this->assertSame('会员充值', $record->value['recharge']['title']);
        $this->assertSame('账户流水', $record->value['profile']['menu_wallet']);
        $this->assertArrayNotHasKey('secret_key', $record->value);

        $this->withAdminToken()->putJson('/admin/configs/miniapp', [
            'config' => [
                'app_name' => '错误配置',
                'secret_key' => 'must-not-be-accepted',
            ],
        ])->assertStatus(422);

        $this->withAdminToken()
            ->getJson('/admin/configs/miniapp')
            ->assertOk()
            ->assertJsonPath('data.config.app_name', '品牌绘图')
            ->assertJsonMissing(['secret_key' => 'must-not-be-accepted']);

        $this->getJson('/api/miniapp/config')
            ->assertOk()
            ->assertJsonPath('data.config.app_name', '品牌绘图')
            ->assertJsonPath('data.config.security_note', '密钥只保存在后台服务端。')
            ->assertJsonPath('data.config.home.hero_cta', '立即创作')
            ->assertJsonPath('data.config.recharge.title', '会员充值')
            ->assertJsonPath('data.config.profile.menu_wallet', '账户流水')
            ->assertJsonMissing(['secret_key' => 'must-not-be-accepted']);
    }

    public function test_public_miniapp_config_does_not_leak_sensitive_backend_settings(): void
    {
        $this->withAdminToken()->putJson('/admin/configs/ai-provider', [
            'name' => 'default',
            'base_url' => 'https://api.openai.com',
            'api_key' => 'sk-public-leak-check',
            'model' => 'gpt-image-1',
            'is_enabled' => true,
        ])->assertOk();

        $this->withAdminToken()->putJson('/admin/configs/cos', [
            'secret_id' => 'AKIDPUBLICCHECK',
            'secret_key' => 'cos-public-leak-check',
            'bucket' => 'images-1250000000',
            'region' => 'ap-guangzhou',
            'is_enabled' => true,
        ])->assertOk();

        $this->withAdminToken()->putJson('/admin/configs/wechat-pay', [
            'mch_id' => '1900000001',
            'app_id' => 'wx1234567890abcdef',
            'api_v3_key' => 'pay-public-leak-check',
            'notify_url' => 'https://api.example.com/api/wechat-pay/notify',
            'is_enabled' => true,
        ])->assertOk();

        $payload = $this->getJson('/api/miniapp/config')
            ->assertOk()
            ->json('data.config');
        $json = json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);

        $this->assertStringNotContainsString('sk-public-leak-check', $json);
        $this->assertStringNotContainsString('cos-public-leak-check', $json);
        $this->assertStringNotContainsString('pay-public-leak-check', $json);
        $this->assertStringNotContainsString('api_key_encrypted', $json);
        $this->assertStringNotContainsString('secret_key_encrypted', $json);
        $this->assertStringNotContainsString('api_v3_key_encrypted', $json);
        $this->assertStringNotContainsString('signature_algorithm', $json);
    }

    public function test_admin_system_health_reports_readiness_without_secret_values(): void
    {
        $this->withAdminToken()->putJson('/admin/configs/ai-provider', [
            'name' => 'default',
            'base_url' => 'https://api.openai.com',
            'api_key' => 'sk-health-secret',
            'model' => 'gpt-image-1',
            'is_enabled' => true,
        ])->assertOk();

        $this->withAdminToken()->putJson('/admin/configs/cos', [
            'secret_id' => 'AKIDHEALTH',
            'secret_key' => 'cos-health-secret',
            'bucket' => 'images-1250000000',
            'region' => 'ap-guangzhou',
            'is_enabled' => true,
        ])->assertOk();

        $this->withAdminToken()->putJson('/admin/configs/wechat-miniapp', [
            'app_id' => 'wxhealthminiapp',
            'app_secret' => 'miniapp-health-secret',
            'is_enabled' => true,
            'allow_mock_login' => false,
        ])->assertOk();

        $this->withAdminToken()->putJson('/admin/configs/wechat-pay', [
            'mch_id' => '1900000001',
            'app_id' => 'wxhealthpay',
            'api_v3_key' => 'pay-health-secret',
            'certificate_serial_no' => 'HEALTHCERT',
            'private_key_path' => '/secure/apiclient_key.pem',
            'platform_certificate_path' => '/secure/platform_cert.pem',
            'notify_url' => 'https://api.example.com/api/wechat-pay/notify',
            'is_enabled' => true,
        ])->assertOk();

        $this->withAdminToken()->putJson('/admin/configs/wechat-ad', [
            'app_id' => 'wxhealthad',
            'rewarded_video_ad_unit_id' => 'adunit-health',
            'reward_diamonds' => 8,
            'daily_limit' => 3,
            'is_enabled' => true,
        ])->assertOk();

        $response = $this->withAdminToken()
            ->getJson('/admin/system/health')
            ->assertOk()
            ->assertJsonPath('data.database.status', 'ok')
            ->assertJsonPath('data.configs.ai_provider.status', 'ready')
            ->assertJsonPath('data.configs.cos.status', 'ready')
            ->assertJsonPath('data.configs.wechat_miniapp.status', 'ready')
            ->assertJsonPath('data.configs.wechat_pay.status', 'ready')
            ->assertJsonPath('data.configs.wechat_ad.status', 'ready')
            ->assertJsonPath('data.configs.ai_provider.has_api_key', true)
            ->assertJsonPath('data.configs.cos.has_secret_key', true)
            ->assertJsonPath('data.configs.wechat_pay.has_api_v3_key', true);

        $json = json_encode($response->json('data'), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        $this->assertStringNotContainsString('sk-health-secret', $json);
        $this->assertStringNotContainsString('cos-health-secret', $json);
        $this->assertStringNotContainsString('miniapp-health-secret', $json);
        $this->assertStringNotContainsString('pay-health-secret', $json);
        $this->assertStringNotContainsString('api_key_encrypted', $json);
        $this->assertStringNotContainsString('secret_key_encrypted', $json);
        $this->assertStringNotContainsString('api_v3_key_encrypted', $json);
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
