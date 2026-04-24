<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AiProviderConfig;
use App\Models\GenerationTask;
use RuntimeException;

class AiProviderService
{
    public function enabledProvider(): AiProviderConfig
    {
        $provider = AiProviderConfig::query()->where('is_enabled', true)->latest('id')->first();

        if (!$provider) {
            throw new RuntimeException('No enabled AI provider config.');
        }

        return $provider;
    }

    public function generate(GenerationTask $task): array
    {
        $provider = $this->enabledProvider();

        return [
            'provider_id' => $provider->id,
            'model' => $provider->model,
            'images' => [],
            'raw' => [],
        ];
    }
}

