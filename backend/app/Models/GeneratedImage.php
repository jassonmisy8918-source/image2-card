<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class GeneratedImage extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'metadata' => 'array',
    ];

    public function generationTask(): BelongsTo
    {
        return $this->belongsTo(GenerationTask::class);
    }
}

