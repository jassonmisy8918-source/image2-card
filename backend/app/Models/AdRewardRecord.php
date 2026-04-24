<?php

declare(strict_types=1);

namespace App\Models;

class AdRewardRecord extends BaseModel
{
    protected $casts = [
        'diamonds' => 'integer',
        'reward_date' => 'date',
    ];
}

