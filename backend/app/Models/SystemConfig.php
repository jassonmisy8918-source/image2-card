<?php

declare(strict_types=1);

namespace App\Models;

class SystemConfig extends BaseModel
{
    protected $casts = [
        'value' => 'array',
    ];
}

