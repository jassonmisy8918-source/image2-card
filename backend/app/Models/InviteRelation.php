<?php

declare(strict_types=1);

namespace App\Models;

class InviteRelation extends BaseModel
{
    protected $casts = [
        'rewarded_at' => 'datetime',
    ];
}

