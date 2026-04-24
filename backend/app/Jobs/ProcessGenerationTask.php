<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\GenerationTask;
use App\Services\AiProviderService;
use App\Services\GenerationService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

class ProcessGenerationTask implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public function __construct(public readonly int $taskId)
    {
    }

    public function handle(AiProviderService $provider, GenerationService $generation): void
    {
        $task = GenerationTask::query()->findOrFail($this->taskId);
        $task->forceFill(['status' => 'processing', 'started_at' => now()])->save();

        try {
            $result = $provider->generate($task);
            $task->forceFill([
                'status' => 'succeeded',
                'response_payload' => $result,
                'finished_at' => now(),
            ])->save();
        } catch (Throwable $exception) {
            $generation->refundOnFailure($task, $exception);
        }
    }
}

