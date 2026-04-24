<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

class RechargePackage extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'diamonds' => 'integer',
        'bonus_diamonds' => 'integer',
        'price_cents' => 'integer',
        'sort_order' => 'integer',
        'is_enabled' => 'boolean',
    ];
}

