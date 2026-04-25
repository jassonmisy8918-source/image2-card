<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiCallLog extends BaseModel
{
    protected $casts = [
        'latency_ms' => 'integer',
        'http_status' => 'integer',
        'request_payload' => 'array',
        'response_payload' => 'array',
    ];

    public function providerConfig(): BelongsTo
    {
        return $this->belongsTo(AiProviderConfig::class, 'ai_provider_config_id');
    }
}

