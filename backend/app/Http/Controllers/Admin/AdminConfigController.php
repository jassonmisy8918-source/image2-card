<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\ConfigService;
use Illuminate\Http\Request;

class AdminConfigController extends Controller
{
    public function updateAiProvider(Request $request, ConfigService $config): array
    {
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:100'],
            'base_url' => ['required', 'url'],
            'api_key' => ['nullable', 'string'],
            'model' => ['required', 'string', 'max:100'],
            'endpoint_path' => ['nullable', 'string', 'max:200'],
            'timeout_seconds' => ['nullable', 'integer', 'min:1', 'max:600'],
            'retry_times' => ['nullable', 'integer', 'min:0', 'max:10'],
            'is_enabled' => ['nullable', 'boolean'],
            'extra' => ['nullable', 'array'],
        ]);

        return $this->success($config->updateAiProvider($data));
    }

    public function updateCos(Request $request, ConfigService $config): array
    {
        $data = $request->validate([
            'secret_id' => ['required', 'string', 'max:200'],
            'secret_key' => ['nullable', 'string'],
            'bucket' => ['required', 'string', 'max:200'],
            'region' => ['required', 'string', 'max:100'],
            'cdn_domain' => ['nullable', 'string', 'max:255'],
            'upload_dir' => ['nullable', 'string', 'max:200'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        return $this->success($config->updateCos($data));
    }

    public function updateWechatPay(Request $request, ConfigService $config): array
    {
        $data = $request->validate([
            'mch_id' => ['required', 'string', 'max:64'],
            'app_id' => ['required', 'string', 'max:64'],
            'api_v3_key' => ['nullable', 'string'],
            'certificate_serial_no' => ['nullable', 'string', 'max:128'],
            'private_key_path' => ['nullable', 'string'],
            'notify_url' => ['required', 'url'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        return $this->success($config->updateWechatPay($data));
    }

    public function updateWechatAd(Request $request, ConfigService $config): array
    {
        $data = $request->validate([
            'app_id' => ['required', 'string', 'max:64'],
            'rewarded_video_ad_unit_id' => ['required', 'string', 'max:128'],
            'reward_diamonds' => ['required', 'integer', 'min:0'],
            'daily_limit' => ['required', 'integer', 'min:0'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        return $this->success($config->updateWechatAd($data));
    }
}
