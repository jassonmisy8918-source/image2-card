<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessGenerationTask;
use App\Models\AdminOperationLog;
use App\Models\AiCallLog;
use App\Models\GenerationTask;
use App\Models\RewardRecord;
use App\Services\AdminOperationLogService;
use App\Services\DiamondService;
use App\Services\GenerationService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AdminOperationController extends Controller
{
    public function generationTasks(Request $request): array
    {
        $query = GenerationTask::query()->with(['imageType', 'upload', 'generatedImages']);
        $this->applyCommonFilters($query, $request, ['id', 'failure_reason', 'prompt_snapshot']);

        if ($request->filled('image_type_id')) {
            $query->where('image_type_id', (int) $request->query('image_type_id'));
        }

        return $this->success($query
            ->latest()
            ->paginate(50)
            ->through(fn (GenerationTask $task): array => $this->formatGenerationTask($task))
            ->toArray());
    }

    public function generationTask(GenerationTask $generationTask): array
    {
        return $this->success([
            'task' => $this->formatGenerationTask($generationTask->load(['imageType', 'upload', 'generatedImages'])),
        ]);
    }

    public function rewardRecords(Request $request): array
    {
        $query = RewardRecord::query();
        $this->applyCommonFilters($query, $request, ['source_type']);

        if ($request->filled('type')) {
            $query->where('type', (string) $request->query('type'));
        }

        if ($request->filled('source_type')) {
            $query->where('source_type', (string) $request->query('source_type'));
        }

        return $this->success($query
            ->latest()
            ->paginate(50)
            ->through(fn (RewardRecord $record): array => $this->formatRewardRecord($record))
            ->toArray());
    }

    public function aiCallLogs(Request $request): array
    {
        $query = AiCallLog::query()->with('providerConfig');

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('provider_id')) {
            $query->where('ai_provider_config_id', (int) $request->query('provider_id'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword): void {
                $inner->where('error_message', 'like', '%' . $keyword . '%');
                if (is_numeric($keyword)) {
                    $inner->orWhere('generation_task_id', (int) $keyword);
                }
            });
        }

        return $this->success($query
            ->latest()
            ->paginate(50)
            ->through(fn (AiCallLog $log): array => $this->formatAiCallLog($log))
            ->toArray());
    }

    public function adminOperationLogs(Request $request): array
    {
        $query = AdminOperationLog::query();

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword): void {
                $inner->where('action', 'like', '%' . $keyword . '%')
                    ->orWhere('target_type', 'like', '%' . $keyword . '%')
                    ->orWhere('ip', 'like', '%' . $keyword . '%');
            });
        }

        if ($request->filled('type')) {
            $query->where('target_type', (string) $request->query('type'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        return $this->success($query->latest()->paginate(50)->toArray());
    }

    public function retryGenerationTask(
        GenerationTask $generationTask,
        Request $request,
        DiamondService $diamonds,
        AdminOperationLogService $log,
    ): array
    {
        if (! in_array($generationTask->status, ['failed', 'pending', 'queued'], true)) {
            throw ValidationException::withMessages([
                'task' => 'Only failed, pending, or queued generation tasks can be retried.',
            ]);
        }

        $generationTask->loadMissing('user');
        if ($generationTask->refunded_at !== null) {
            $diamonds->debit($generationTask->user, (int) $generationTask->diamonds_cost, 'generation_retry', (int) $generationTask->id);
        }

        $generationTask->forceFill([
            'status' => 'queued',
            'failure_reason' => null,
            'queued_at' => now(),
            'started_at' => null,
            'finished_at' => null,
            'refunded_at' => null,
        ])->save();

        ProcessGenerationTask::dispatch((int) $generationTask->id);

        $log->record($request, 'generation_tasks.retry', 'generation_task', (int) $generationTask->id);

        return $this->accepted(['task' => $this->formatGenerationTask($generationTask->refresh()->load(['imageType', 'upload', 'generatedImages']))]);
    }

    public function refundGenerationTask(
        GenerationTask $generationTask,
        Request $request,
        GenerationService $generation,
        AdminOperationLogService $log,
    ): array {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        if ($generationTask->refunded_at !== null) {
            throw ValidationException::withMessages([
                'task' => 'Generation task was already refunded.',
            ]);
        }

        $generation->refundOnFailure($generationTask, $data['reason'] ?? 'Admin refund.');
        $log->record($request, 'generation_tasks.refund', 'generation_task', (int) $generationTask->id, [
            'reason' => $data['reason'] ?? null,
        ]);

        return $this->success(['task' => $this->formatGenerationTask($generationTask->refresh()->load(['imageType', 'upload', 'generatedImages']))]);
    }

    private function applyCommonFilters($query, Request $request, array $keywordColumns): void
    {
        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', (int) $request->query('user_id'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword, $keywordColumns): void {
                foreach ($keywordColumns as $index => $column) {
                    $method = $index === 0 ? 'where' : 'orWhere';
                    $inner->{$method}($column, 'like', '%' . $keyword . '%');
                }
            });
        }
    }

    private function formatGenerationTask(GenerationTask $task): array
    {
        $data = $task->toArray();
        $imageType = $task->relationLoaded('imageType') ? $task->imageType : null;
        $upload = $task->relationLoaded('upload') ? $task->upload : null;
        $generatedImages = $task->relationLoaded('generatedImages') ? $task->generatedImages : collect();

        return array_merge($data, [
            'image_type_name' => $imageType?->name,
            'prompt' => $task->prompt_snapshot,
            'input_payload' => $task->request_payload,
            'input_image_url' => $upload?->url,
            'result_images' => $generatedImages->pluck('url')->values()->all(),
            'completed_at' => $task->finished_at?->toIso8601String(),
        ]);
    }

    private function formatRewardRecord(RewardRecord $record): array
    {
        return array_merge($record->toArray(), [
            'granted_at' => $record->claimed_at?->toIso8601String(),
            'grantedAt' => $record->claimed_at?->toIso8601String(),
        ]);
    }

    private function formatAiCallLog(AiCallLog $log): array
    {
        $provider = $log->relationLoaded('providerConfig') ? $log->providerConfig : null;

        return array_merge($log->toArray(), [
            'provider_name' => $provider?->name,
            'model' => $provider?->model,
            'endpoint_path' => $provider?->endpoint_path,
            'providerName' => $provider?->name,
            'endpointPath' => $provider?->endpoint_path,
            'httpStatus' => $log->http_status,
        ]);
    }
}

