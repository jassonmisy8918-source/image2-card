<?php

declare(strict_types=1);

namespace App\Models;

class AdminOperationLog extends BaseModel
{
    protected $casts = [
        'payload' => 'array',
    ];
}

