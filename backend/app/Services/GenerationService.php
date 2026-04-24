<?php

declare(strict_types=1);

namespace App\Services;

use App\Jobs\ProcessGenerationTask;
use App\Models\GenerationTask;
use App\Models\ImageType;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Throwable;

class GenerationService
{
    public function __construct(
        private readonly DiamondService $diamonds,
    ) {
    }

    public function create(User $user, ImageType $imageType, ?Upload $upload, array $payload): GenerationTask
    {
        $task = DB::transaction(function () use ($user, $imageType, $upload, $payload): GenerationTask {
            $task = GenerationTask::query()->create([
                'user_id' => $user->id,
                'image_type_id' => $imageType->id,
                'upload_id' => $upload?->id,
                'status' => 'pending',
                'diamonds_cost' => $imageType->price_diamonds,
                'prompt_snapshot' => $imageType->prompt_template,
                'request_payload' => $payload,
            ]);

            $this->diamonds->debit($user, (int) $imageType->price_diamonds, 'generation_task', (int) $task->id);
            $task->forceFill(['status' => 'queued', 'queued_at' => now()])->save();

            return $task;
        });

        ProcessGenerationTask::dispatch($task->id);

        return $task;
    }

    public function refundOnFailure(GenerationTask $task, Throwable|string $reason): void
    {
        if ($task->refunded_at !== null) {
            return;
        }

        $task->loadMissing('user');
        $this->diamonds->credit($task->user, (int) $task->diamonds_cost, 'generation_refund', (int) $task->id);
        $task->forceFill([
            'status' => 'failed',
            'failure_reason' => is_string($reason) ? $reason : $reason->getMessage(),
            'refunded_at' => now(),
            'finished_at' => now(),
        ])->save();
    }
}
