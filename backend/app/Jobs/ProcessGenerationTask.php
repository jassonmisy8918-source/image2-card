<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\GenerationTask;
use App\Services\AiProviderService;
use App\Services\CosStorageService;
use App\Services\GenerationService;
use App\Services\RewardService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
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

    public function handle(
        AiProviderService $provider,
        GenerationService $generation,
        CosStorageService $storage,
        RewardService $rewards,
    ): void
    {
        $task = DB::transaction(function (): ?GenerationTask {
            $lockedTask = GenerationTask::query()->lockForUpdate()->findOrFail($this->taskId);

            if (! in_array($lockedTask->status, ['pending', 'queued'], true)) {
                return null;
            }

            $lockedTask->forceFill(['status' => 'processing', 'started_at' => now()])->save();

            return $lockedTask;
        });

        if ($task === null) {
            return;
        }

        try {
            $result = $provider->generate($task);
            $storedImages = $storage->storeGeneratedImagesFromProviderResult($task, $result);
            $task->forceFill([
                'status' => 'succeeded',
                'response_payload' => array_merge($result, [
                    'stored_images' => array_map(
                        static fn (array $image): array => [
                            'id' => $image['id'] ?? null,
                            'cos_key' => $image['cos_key'] ?? null,
                            'url' => $image['url'] ?? null,
                        ],
                        $storedImages,
                    ),
                ]),
                'finished_at' => now(),
            ])->save();
            $rewards->grantFirstGenerationIfEligible($task->refresh());
        } catch (Throwable $exception) {
            $generation->refundOnFailure($task, $exception);
        }
    }
}

