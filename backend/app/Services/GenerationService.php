<?php

declare(strict_types=1);

namespace App\Services;

use App\Jobs\ProcessGenerationTask;
use App\Models\GenerationTask;
use App\Models\ImageType;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class GenerationService
{
    public function __construct(
        private readonly DiamondService $diamonds,
    ) {
    }

    public function create(User $user, ImageType $imageType, ?Upload $upload, array $payload): GenerationTask
    {
        $generateCount = $this->resolveGenerateCount($payload);
        $diamondsCost = (int) $imageType->price_diamonds * $generateCount;
        $inputParams = is_array($payload['input_params'] ?? null) ? $payload['input_params'] : [];
        $payload['input_params'] = array_merge($inputParams, [
            'count' => $generateCount,
        ]);

        $task = DB::transaction(function () use ($user, $imageType, $upload, $payload, $diamondsCost): GenerationTask {
            $task = GenerationTask::query()->create([
                'user_id' => $user->id,
                'image_type_id' => $imageType->id,
                'upload_id' => $upload?->id,
                'status' => 'pending',
                'diamonds_cost' => $diamondsCost,
                'prompt_snapshot' => $imageType->prompt_template,
                'request_payload' => $payload,
            ]);

            $this->diamonds->debit($user, $diamondsCost, 'generation_task', (int) $task->id);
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

    public function retry(GenerationTask $task): GenerationTask
    {
        if (! in_array($task->status, ['failed', 'cancelled'], true)) {
            throw ValidationException::withMessages([
                'task' => 'Only failed or cancelled generation tasks can be retried.',
            ]);
        }

        $task = DB::transaction(function () use ($task): GenerationTask {
            $lockedTask = GenerationTask::query()->lockForUpdate()->findOrFail($task->id);
            $lockedTask->loadMissing('user');

            if ($lockedTask->refunded_at !== null) {
                $this->diamonds->debit($lockedTask->user, (int) $lockedTask->diamonds_cost, 'generation_retry', (int) $lockedTask->id);
            }

            $lockedTask->forceFill([
                'status' => 'queued',
                'failure_reason' => null,
                'queued_at' => now(),
                'started_at' => null,
                'finished_at' => null,
                'refunded_at' => null,
            ])->save();

            return $lockedTask;
        });

        ProcessGenerationTask::dispatch((int) $task->id);

        return $task;
    }

    public function cancel(GenerationTask $task, string $reason = 'User cancelled.'): GenerationTask
    {
        if (! in_array($task->status, ['pending', 'queued'], true)) {
            throw ValidationException::withMessages([
                'task' => 'Only pending or queued generation tasks can be cancelled.',
            ]);
        }

        return DB::transaction(function () use ($task, $reason): GenerationTask {
            $lockedTask = GenerationTask::query()->lockForUpdate()->findOrFail($task->id);

            if (! in_array($lockedTask->status, ['pending', 'queued'], true)) {
                throw ValidationException::withMessages([
                    'task' => 'Only pending or queued generation tasks can be cancelled.',
                ]);
            }

            $lockedTask->loadMissing('user');
            if ($lockedTask->refunded_at === null) {
                $this->diamonds->credit(
                    $lockedTask->user,
                    (int) $lockedTask->diamonds_cost,
                    'generation_refund',
                    (int) $lockedTask->id,
                    $reason,
                );
            }

            $lockedTask->forceFill([
                'status' => 'cancelled',
                'failure_reason' => $reason,
                'finished_at' => now(),
                'refunded_at' => now(),
            ])->save();

            return $lockedTask;
        });
    }

    public function deleteForUser(GenerationTask $task): void
    {
        if (in_array($task->status, ['pending', 'queued'], true)) {
            $task = $this->cancel($task, 'User deleted pending generation task.');
        }

        if ($task->status === 'processing') {
            throw ValidationException::withMessages([
                'task' => 'Processing generation tasks cannot be deleted until they finish.',
            ]);
        }

        $task->delete();
    }

    private function resolveGenerateCount(array $payload): int
    {
        $inputParams = is_array($payload['input_params'] ?? null) ? $payload['input_params'] : [];
        $count = (int) ($inputParams['count'] ?? 1);

        return in_array($count, [1, 2, 4], true) ? $count : 1;
    }
}
