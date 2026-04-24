<?php

declare(strict_types=1);

namespace App\Models;

class AiCallLog extends BaseModel
{
    protected $casts = [
        'latency_ms' => 'integer',
        'request_payload' => 'array',
        'response_payload' => 'array',
    ];
}

