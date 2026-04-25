<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AiProviderConfig;
use App\Models\CosConfig;
use App\Models\SystemConfig;
use App\Models\WechatAdConfig;
use App\Models\WechatPayConfig;
use Illuminate\Support\Facades\Crypt;
use Throwable;

class ConfigService
{
    private const MINIAPP_GROUP = 'miniapp';
    private const MINIAPP_RUNTIME_KEY = 'runtime';
    private const WECHAT_GROUP = 'wechat';
    private const WECHAT_MINIAPP_KEY = 'miniapp_auth';
    private const WECHAT_PAY_GROUP = 'wechat_pay';
    private const WECHAT_PAY_PLATFORM_KEY = 'platform_certificate';

    public function currentAiProvider(): ?array
    {
        $config = AiProviderConfig::query()->latest('id')->first();

        return $config ? $this->maskAiProvider($config) : null;
    }

    public function updateAiProvider(array $payload): array
    {
        $name = (string) ($payload['name'] ?? 'default');
        $existing = AiProviderConfig::query()->where('name', $name)->first();
        $data = [
            'name' => $name,
            'base_url' => $payload['base_url'],
            'model' => $payload['model'],
            'endpoint_path' => $payload['endpoint_path'] ?? '/v1/images/generations',
            'timeout_seconds' => (int) ($payload['timeout_seconds'] ?? 60),
            'retry_times' => (int) ($payload['retry_times'] ?? 1),
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
            'extra' => $payload['extra'] ?? null,
        ];

        if (! empty($payload['api_key'])) {
            $data['api_key_encrypted'] = Crypt::encryptString((string) $payload['api_key']);
        }

        $config = AiProviderConfig::query()->updateOrCreate(['id' => $existing?->id], $data);

        return ['config' => $this->maskAiProvider($config)];
    }

    public function currentCos(): ?array
    {
        $config = CosConfig::query()->latest('id')->first();

        return $config ? $this->maskCos($config) : null;
    }

    public function updateCos(array $payload): array
    {
        $existing = CosConfig::query()->latest('id')->first();
        $data = [
            'secret_id' => $payload['secret_id'],
            'bucket' => $payload['bucket'],
            'region' => $payload['region'],
            'cdn_domain' => $payload['cdn_domain'] ?? null,
            'upload_dir' => $payload['upload_dir'] ?? 'uploads',
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
        ];

        if (! empty($payload['secret_key'])) {
            $data['secret_key_encrypted'] = Crypt::encryptString((string) $payload['secret_key']);
        }

        $config = CosConfig::query()->updateOrCreate(['id' => $existing?->id], $data);

        return ['config' => $this->maskCos($config)];
    }

    public function currentWechatMiniapp(): array
    {
        $credentials = $this->wechatMiniappCredentials();

        return [
            'app_id' => $credentials['app_id'],
            'is_enabled' => $credentials['is_enabled'],
            'allow_mock_login' => $credentials['allow_mock_login'],
            'has_app_secret' => $credentials['app_secret'] !== '',
        ];
    }

    public function updateWechatMiniapp(array $payload): array
    {
        $current = $this->storedWechatMiniappValue();
        $value = [
            'app_id' => $payload['app_id'],
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
            'allow_mock_login' => (bool) ($payload['allow_mock_login'] ?? false),
        ];

        if (! empty($payload['app_secret'])) {
            $value['app_secret_encrypted'] = Crypt::encryptString((string) $payload['app_secret']);
        } elseif (! empty($current['app_secret_encrypted'])) {
            $value['app_secret_encrypted'] = $current['app_secret_encrypted'];
        }

        SystemConfig::query()->updateOrCreate(
            [
                'config_group' => self::WECHAT_GROUP,
                'key' => self::WECHAT_MINIAPP_KEY,
            ],
            [
                'value' => $value,
                'remark' => 'Wechat miniapp login credentials managed by admin.',
            ],
        );

        return ['config' => $this->currentWechatMiniapp()];
    }

    /**
     * @return array{app_id: string, app_secret: string, is_enabled: bool, allow_mock_login: bool}
     */
    public function wechatMiniappCredentials(): array
    {
        $stored = $this->storedWechatMiniappValue();
        $appId = $this->stringValue($stored['app_id'] ?? null, (string) config('services.wechat.miniapp.appid', ''));
        $secret = $this->decryptNullableString($stored['app_secret_encrypted'] ?? null)
            ?: (string) config('services.wechat.miniapp.secret', '');

        $hasStoredConfig = $stored !== [];

        return [
            'app_id' => $appId,
            'app_secret' => $secret,
            'is_enabled' => $hasStoredConfig
                ? (bool) ($stored['is_enabled'] ?? false)
                : ($appId !== '' && $secret !== ''),
            'allow_mock_login' => $hasStoredConfig
                ? (bool) ($stored['allow_mock_login'] ?? false)
                : (bool) config('services.wechat.miniapp.mock_login', false),
        ];
    }

    public function currentWechatPay(): ?array
    {
        $config = WechatPayConfig::query()->latest('id')->first();

        if (! $config) {
            return null;
        }

        return array_merge($this->maskWechatPay($config), [
            'platform_certificate_path' => $this->wechatPayPlatformCertificatePath(),
        ]);
    }

    public function updateWechatPay(array $payload): array
    {
        $existing = WechatPayConfig::query()->latest('id')->first();
        $data = [
            'mch_id' => $payload['mch_id'],
            'app_id' => $payload['app_id'],
            'certificate_serial_no' => $payload['certificate_serial_no'] ?? null,
            'private_key_path' => $payload['private_key_path'] ?? null,
            'notify_url' => $payload['notify_url'],
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
        ];

        if (! empty($payload['api_v3_key'])) {
            $data['api_v3_key_encrypted'] = Crypt::encryptString((string) $payload['api_v3_key']);
        }

        $config = WechatPayConfig::query()->updateOrCreate(['id' => $existing?->id], $data);

        if (array_key_exists('platform_certificate_path', $payload)) {
            SystemConfig::query()->updateOrCreate(
                [
                    'config_group' => self::WECHAT_PAY_GROUP,
                    'key' => self::WECHAT_PAY_PLATFORM_KEY,
                ],
                [
                    'value' => [
                        'platform_certificate_path' => (string) ($payload['platform_certificate_path'] ?? ''),
                    ],
                    'remark' => 'Wechat Pay platform certificate path or PEM managed by admin.',
                ],
            );
        }

        return ['config' => $this->currentWechatPay()];
    }

    public function wechatPayPlatformCertificatePath(): string
    {
        $record = SystemConfig::query()
            ->where('config_group', self::WECHAT_PAY_GROUP)
            ->where('key', self::WECHAT_PAY_PLATFORM_KEY)
            ->first();

        $value = is_array($record?->value) ? $record->value : [];

        return $this->stringValue(
            $value['platform_certificate_path'] ?? null,
            (string) config('services.wechat.pay.platform_certificate_path', ''),
        );
    }

    public function currentWechatAd(): ?array
    {
        $config = WechatAdConfig::query()->latest('id')->first();

        return $config?->toArray();
    }

    public function updateWechatAd(array $payload): array
    {
        $existing = WechatAdConfig::query()->latest('id')->first();
        $config = WechatAdConfig::query()->updateOrCreate(
            ['id' => $existing?->id],
            [
                'app_id' => $payload['app_id'],
                'rewarded_video_ad_unit_id' => $payload['rewarded_video_ad_unit_id'],
                'reward_diamonds' => (int) ($payload['reward_diamonds'] ?? 0),
                'daily_limit' => (int) ($payload['daily_limit'] ?? 0),
                'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
            ],
        );

        return ['config' => $config->toArray()];
    }

    public function currentMiniappConfig(): array
    {
        $record = SystemConfig::query()
            ->where('config_group', self::MINIAPP_GROUP)
            ->where('key', self::MINIAPP_RUNTIME_KEY)
            ->first();

        $stored = is_array($record?->value) ? $record->value : [];

        return $this->normalizeMiniappConfig(
            array_replace_recursive($this->defaultMiniappConfig(), $stored),
        );
    }

    public function publicMiniappConfig(): array
    {
        return ['config' => $this->currentMiniappConfig()];
    }

    public function updateMiniappConfig(array $payload): array
    {
        $incoming = is_array($payload['config'] ?? null) ? $payload['config'] : [];
        $config = $this->normalizeMiniappConfig(
            array_replace_recursive($this->currentMiniappConfig(), $incoming),
        );

        SystemConfig::query()->updateOrCreate(
            [
                'config_group' => self::MINIAPP_GROUP,
                'key' => self::MINIAPP_RUNTIME_KEY,
            ],
            [
                'value' => $config,
                'remark' => 'Public miniapp runtime copy and feature switches managed by admin.',
            ],
        );

        return ['config' => $config];
    }

    private function defaultMiniappConfig(): array
    {
        return [
            'app_name' => 'AI绘图',
            'security_note' => '小程序只调用后端接口，AI Key、COS Secret、微信支付密钥都保存在服务端。',
            'login' => [
                'title' => 'AI绘图',
                'subtitle' => '微信登录后即可创作头像、写真和证件照。',
                'button_text' => '微信一键登录',
            ],
            'home' => [
                'title' => 'AI绘图',
                'hero_title' => '一键生成专属头像',
                'hero_subtitle' => '上传照片，选择模板，快速出图',
                'hero_cta' => '开始创作',
                'category_title' => '分类入口',
                'category_all_text' => '全部',
                'hot_title' => '热门推荐',
                'latest_title' => '最新上线',
            ],
            'create' => [
                'title' => '开始创作',
                'subtitle' => '上传原图，选择模板，生成专属图片',
                'upload_text' => '上传原图',
                'template_label' => '当前模板',
                'template_placeholder' => '请选择模板',
                'template_hint' => '从分类或模板详情进入后会自动带入模板',
                'template_id_placeholder' => '模板 ID',
                'count_label' => '生成数量',
                'price_prefix' => '本次生成需要',
                'submit_text' => '立即生成',
                'missing_template_toast' => '请选择模板',
                'missing_upload_toast' => '请先上传原图',
            ],
            'status' => [
                'title' => '任务状态',
                'loading_text' => '加载中',
                'task_id_label' => '任务 ID',
                'refresh_text' => '刷新',
            ],
            'units' => [
                'diamond' => '钻石',
            ],
            'features' => [
                'show_center_create_tab' => true,
            ],
        ];
    }

    private function normalizeMiniappConfig(array $config): array
    {
        $default = $this->defaultMiniappConfig();
        $login = $this->arrayValue($config['login'] ?? null);
        $home = $this->arrayValue($config['home'] ?? null);
        $create = $this->arrayValue($config['create'] ?? null);
        $status = $this->arrayValue($config['status'] ?? null);
        $units = $this->arrayValue($config['units'] ?? null);
        $features = $this->arrayValue($config['features'] ?? null);

        return [
            'app_name' => $this->stringValue($config['app_name'] ?? null, $default['app_name']),
            'security_note' => $this->stringValue($config['security_note'] ?? null, $default['security_note']),
            'login' => [
                'title' => $this->stringValue($login['title'] ?? null, $default['login']['title']),
                'subtitle' => $this->stringValue($login['subtitle'] ?? null, $default['login']['subtitle']),
                'button_text' => $this->stringValue($login['button_text'] ?? null, $default['login']['button_text']),
            ],
            'home' => [
                'title' => $this->stringValue($home['title'] ?? null, $default['home']['title']),
                'hero_title' => $this->stringValue($home['hero_title'] ?? null, $default['home']['hero_title']),
                'hero_subtitle' => $this->stringValue($home['hero_subtitle'] ?? null, $default['home']['hero_subtitle']),
                'hero_cta' => $this->stringValue($home['hero_cta'] ?? null, $default['home']['hero_cta']),
                'category_title' => $this->stringValue($home['category_title'] ?? null, $default['home']['category_title']),
                'category_all_text' => $this->stringValue($home['category_all_text'] ?? null, $default['home']['category_all_text']),
                'hot_title' => $this->stringValue($home['hot_title'] ?? null, $default['home']['hot_title']),
                'latest_title' => $this->stringValue($home['latest_title'] ?? null, $default['home']['latest_title']),
            ],
            'create' => [
                'title' => $this->stringValue($create['title'] ?? null, $default['create']['title']),
                'subtitle' => $this->stringValue($create['subtitle'] ?? null, $default['create']['subtitle']),
                'upload_text' => $this->stringValue($create['upload_text'] ?? null, $default['create']['upload_text']),
                'template_label' => $this->stringValue($create['template_label'] ?? null, $default['create']['template_label']),
                'template_placeholder' => $this->stringValue($create['template_placeholder'] ?? null, $default['create']['template_placeholder']),
                'template_hint' => $this->stringValue($create['template_hint'] ?? null, $default['create']['template_hint']),
                'template_id_placeholder' => $this->stringValue($create['template_id_placeholder'] ?? null, $default['create']['template_id_placeholder']),
                'count_label' => $this->stringValue($create['count_label'] ?? null, $default['create']['count_label']),
                'price_prefix' => $this->stringValue($create['price_prefix'] ?? null, $default['create']['price_prefix']),
                'submit_text' => $this->stringValue($create['submit_text'] ?? null, $default['create']['submit_text']),
                'missing_template_toast' => $this->stringValue($create['missing_template_toast'] ?? null, $default['create']['missing_template_toast']),
                'missing_upload_toast' => $this->stringValue($create['missing_upload_toast'] ?? null, $default['create']['missing_upload_toast']),
            ],
            'status' => [
                'title' => $this->stringValue($status['title'] ?? null, $default['status']['title']),
                'loading_text' => $this->stringValue($status['loading_text'] ?? null, $default['status']['loading_text']),
                'task_id_label' => $this->stringValue($status['task_id_label'] ?? null, $default['status']['task_id_label']),
                'refresh_text' => $this->stringValue($status['refresh_text'] ?? null, $default['status']['refresh_text']),
            ],
            'units' => [
                'diamond' => $this->stringValue($units['diamond'] ?? null, $default['units']['diamond']),
            ],
            'features' => [
                'show_center_create_tab' => is_bool($features['show_center_create_tab'] ?? null)
                    ? $features['show_center_create_tab']
                    : $default['features']['show_center_create_tab'],
            ],
        ];
    }

    private function storedWechatMiniappValue(): array
    {
        $record = SystemConfig::query()
            ->where('config_group', self::WECHAT_GROUP)
            ->where('key', self::WECHAT_MINIAPP_KEY)
            ->first();

        return is_array($record?->value) ? $record->value : [];
    }

    private function decryptNullableString(mixed $value): ?string
    {
        if (! is_string($value) || $value === '') {
            return null;
        }

        try {
            return Crypt::decryptString($value);
        } catch (Throwable) {
            return null;
        }
    }

    private function arrayValue(mixed $value): array
    {
        return is_array($value) ? $value : [];
    }

    private function stringValue(mixed $value, string $default): string
    {
        return is_string($value) ? $value : $default;
    }

    private function maskAiProvider(AiProviderConfig $config): array
    {
        $data = $config->makeHidden(['api_key_encrypted'])->toArray();
        if (is_array($data['extra'] ?? null)) {
            $data['extra'] = $this->redactSensitiveArray($data['extra']);
        }

        return array_merge($data, [
            'has_api_key' => ! empty($config->api_key_encrypted),
        ]);
    }

    private function maskCos(CosConfig $config): array
    {
        return array_merge($config->makeHidden(['secret_key_encrypted'])->toArray(), [
            'has_secret_key' => ! empty($config->secret_key_encrypted),
        ]);
    }

    private function maskWechatPay(WechatPayConfig $config): array
    {
        $data = $config->makeHidden(['api_v3_key_encrypted'])->toArray();
        $privateKeyPath = (string) ($data['private_key_path'] ?? '');
        if (str_contains($privateKeyPath, '-----BEGIN ')) {
            $data['private_key_path'] = '[configured_pem]';
        }

        return array_merge($data, [
            'has_api_v3_key' => ! empty($config->api_v3_key_encrypted),
            'has_private_key' => $privateKeyPath !== '',
        ]);
    }

    private function redactSensitiveArray(array $payload): array
    {
        $redacted = [];
        foreach ($payload as $key => $value) {
            if (is_string($key) && $this->isSensitiveOutputKey($key)) {
                $redacted[$key] = '[redacted]';

                continue;
            }

            $redacted[$key] = is_array($value) ? $this->redactSensitiveArray($value) : $value;
        }

        return $redacted;
    }

    private function isSensitiveOutputKey(string $key): bool
    {
        $normalized = str_replace(['-', '.'], '_', strtolower($key));
        foreach (['api_key', 'apikey', 'api_v3_key', 'authorization', 'password', 'private_key', 'secret', 'token'] as $fragment) {
            if (str_contains($normalized, $fragment)) {
                return true;
            }
        }

        return false;
    }
}
