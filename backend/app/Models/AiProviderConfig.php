<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

class AiProviderConfig extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'timeout_seconds' => 'integer',
        'retry_times' => 'integer',
        'is_enabled' => 'boolean',
        'extra' => 'array',
    ];
}

