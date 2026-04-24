<?php

declare(strict_types=1);

namespace App\Models;

class RewardRule extends BaseModel
{
    protected $casts = [
        'is_enabled' => 'boolean',
        'diamonds' => 'integer',
        'trigger_conditions' => 'array',
        'claim_limits' => 'array',
    ];
}

