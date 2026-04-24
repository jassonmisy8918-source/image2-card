<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AiProviderConfig;
use App\Models\CosConfig;
use App\Models\WechatAdConfig;
use App\Models\WechatPayConfig;
use Illuminate\Support\Facades\Crypt;

class ConfigService
{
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

        return ['config' => $this->maskWechatPay($config)];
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

    private function maskAiProvider(AiProviderConfig $config): array
    {
        return array_merge($config->makeHidden(['api_key_encrypted'])->toArray(), [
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
        return array_merge($config->makeHidden(['api_v3_key_encrypted'])->toArray(), [
            'has_api_v3_key' => ! empty($config->api_v3_key_encrypted),
        ]);
    }
}
