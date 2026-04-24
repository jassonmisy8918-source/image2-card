<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class ImageType extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'price_diamonds' => 'integer',
        'output_params' => 'array',
        'sort_order' => 'integer',
        'is_enabled' => 'boolean',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}

