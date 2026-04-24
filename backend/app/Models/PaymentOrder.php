<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PaymentOrder extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'amount_cents' => 'integer',
        'diamonds' => 'integer',
        'prepay_payload' => 'array',
        'notify_payload' => 'array',
        'paid_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

