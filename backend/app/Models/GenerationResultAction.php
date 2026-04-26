<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GenerationResultAction extends BaseModel
{
    protected $casts = [
        'result_index' => 'integer',
        'metadata' => 'array',
    ];

    public function generationTask(): BelongsTo
    {
        return $this->belongsTo(GenerationTask::class);
    }

    public function generatedImage(): BelongsTo
    {
        return $this->belongsTo(GeneratedImage::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
