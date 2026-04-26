<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class GenerationTask extends BaseModel
{
    use SoftDeletes;

    protected $casts = [
        'diamonds_cost' => 'integer',
        'request_payload' => 'array',
        'response_payload' => 'array',
        'queued_at' => 'datetime',
        'started_at' => 'datetime',
        'finished_at' => 'datetime',
        'refunded_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function imageType(): BelongsTo
    {
        return $this->belongsTo(ImageType::class);
    }

    public function upload(): BelongsTo
    {
        return $this->belongsTo(Upload::class);
    }

    public function generatedImages(): HasMany
    {
        return $this->hasMany(GeneratedImage::class);
    }

    public function resultActions(): HasMany
    {
        return $this->hasMany(GenerationResultAction::class)->latest();
    }
}

