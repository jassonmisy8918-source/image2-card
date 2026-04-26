<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiProviderConfig;
use App\Models\CosConfig;
use App\Models\GenerationTask;
use App\Models\SystemConfig;
use App\Models\WechatAdConfig;
use App\Models\WechatPayConfig;
use Illuminate\Support\Facades\DB;
use Throwable;

class AdminHealthController extends Controller
{
    public function show(): array
    {
        $database = $this->database();
        $configs = [
            'ai_provider' => $this->aiProvider(),
            'cos' => $this->cos(),
            'wechat_miniapp' => $this->wechatMiniapp(),
            'wechat_pay' => $this->wechatPay(),
            'wechat_ad' => $this->wechatAd(),
        ];
        $queue = $this->queue();

        return $this->success([
            'status' => $this->overallStatus($database, $configs, $queue),
            'checked_at' => now()->toIso8601String(),
            'environment' => app()->environment(),
            'app' => [
                'name' => config('app.name'),
                'debug' => (bool) config('app.debug'),
                'url_configured' => filled((string) config('app.url')),
            ],
            'database' => $database,
            'queue' => $queue,
            'configs' => $configs,
            'storage' => [
                'storage_path_writable' => is_writable(storage_path()),
                'logs_path_writable' => is_writable(storage_path('logs')),
            ],
        ]);
    }

    private function database(): array
    {
        $connection = (string) config('database.default', 'unknown');

        try {
            DB::connection()->getPdo();

            return [
                'status' => 'ok',
                'connection' => $connection,
            ];
        } catch (Throwable $exception) {
            return [
                'status' => 'error',
                'connection' => $connection,
                'error' => $exception::class,
            ];
        }
    }

    private function queue(): array
    {
        $connection = (string) config('queue.default', env('QUEUE_CONNECTION', 'sync'));
        $pending = null;

        try {
            $pending = GenerationTask::query()->whereIn('status', ['pending', 'queued', 'processing'])->count();
        } catch (Throwable) {
            $pending = null;
        }

        return [
            'status' => $connection === 'sync' ? 'needs_async_worker' : 'configured',
            'connection' => $connection,
            'async_worker_recommended' => true,
            'pending_generation_tasks' => $pending,
        ];
    }

    private function aiProvider(): array
    {
        $config = AiProviderConfig::query()->latest('id')->first();
        $enabled = (bool) ($config?->is_enabled ?? false);

        return [
            'status' => $this->status($enabled && filled($config?->api_key_encrypted)),
            'configured' => $config !== null,
            'enabled' => $enabled,
            'has_api_key' => filled($config?->api_key_encrypted),
            'base_url_configured' => filled($config?->base_url),
            'model_configured' => filled($config?->model),
            'timeout_seconds' => $config?->timeout_seconds,
            'retry_times' => $config?->retry_times,
        ];
    }

    private function cos(): array
    {
        $config = CosConfig::query()->latest('id')->first();
        $enabled = (bool) ($config?->is_enabled ?? false);

        return [
            'status' => $this->status($enabled && filled($config?->secret_key_encrypted)),
            'configured' => $config !== null,
            'enabled' => $enabled,
            'has_secret_key' => filled($config?->secret_key_encrypted),
            'bucket_configured' => filled($config?->bucket),
            'region_configured' => filled($config?->region),
            'cdn_domain_configured' => filled($config?->cdn_domain),
            'upload_dir_configured' => filled($config?->upload_dir),
        ];
    }

    private function wechatMiniapp(): array
    {
        $record = SystemConfig::query()
            ->where('config_group', 'wechat')
            ->where('key', 'miniapp_auth')
            ->first();
        $value = is_array($record?->value) ? $record->value : [];
        $enabled = (bool) ($value['is_enabled'] ?? false);
        $hasSecret = filled($value['app_secret_encrypted'] ?? null);

        return [
            'status' => $this->status($enabled && filled($value['app_id'] ?? null) && $hasSecret),
            'configured' => $record !== null,
            'enabled' => $enabled,
            'app_id_configured' => filled($value['app_id'] ?? null),
            'has_app_secret' => $hasSecret,
            'allow_mock_login' => (bool) ($value['allow_mock_login'] ?? false),
        ];
    }

    private function wechatPay(): array
    {
        $config = WechatPayConfig::query()->latest('id')->first();
        $enabled = (bool) ($config?->is_enabled ?? false);
        $platformCertificate = SystemConfig::query()
            ->where('config_group', 'wechat_pay')
            ->where('key', 'platform_certificate')
            ->first();
        $platformValue = is_array($platformCertificate?->value) ? $platformCertificate->value : [];

        return [
            'status' => $this->status(
                $enabled
                    && filled($config?->mch_id)
                    && filled($config?->app_id)
                    && filled($config?->api_v3_key_encrypted)
                    && filled($config?->private_key_path)
                    && filled($config?->certificate_serial_no)
                    && filled($config?->notify_url)
                    && filled($platformValue['platform_certificate_path'] ?? null)
            ),
            'configured' => $config !== null,
            'enabled' => $enabled,
            'mch_id_configured' => filled($config?->mch_id),
            'app_id_configured' => filled($config?->app_id),
            'has_api_v3_key' => filled($config?->api_v3_key_encrypted),
            'private_key_configured' => filled($config?->private_key_path),
            'certificate_serial_no_configured' => filled($config?->certificate_serial_no),
            'notify_url_configured' => filled($config?->notify_url),
            'platform_certificate_configured' => filled($platformValue['platform_certificate_path'] ?? null),
        ];
    }

    private function wechatAd(): array
    {
        $config = WechatAdConfig::query()->latest('id')->first();
        $enabled = (bool) ($config?->is_enabled ?? false);

        return [
            'status' => $this->status($enabled && filled($config?->rewarded_video_ad_unit_id)),
            'configured' => $config !== null,
            'enabled' => $enabled,
            'app_id_configured' => filled($config?->app_id),
            'rewarded_video_ad_unit_id_configured' => filled($config?->rewarded_video_ad_unit_id),
            'reward_diamonds' => $config?->reward_diamonds,
            'daily_limit' => $config?->daily_limit,
        ];
    }

    private function status(bool $ready): string
    {
        return $ready ? 'ready' : 'missing_config';
    }

    private function overallStatus(array $database, array $configs, array $queue): string
    {
        if (($database['status'] ?? null) !== 'ok') {
            return 'error';
        }

        foreach ($configs as $config) {
            if (($config['status'] ?? null) !== 'ready') {
                return 'degraded';
            }
        }

        return ($queue['status'] ?? null) === 'configured' ? 'ready' : 'degraded';
    }
}
