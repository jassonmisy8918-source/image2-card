<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

class CosConfig extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'is_enabled' => 'boolean',
    ];
}

