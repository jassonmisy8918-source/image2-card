<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

class WechatAdConfig extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'reward_diamonds' => 'integer',
        'daily_limit' => 'integer',
        'is_enabled' => 'boolean',
    ];
}

