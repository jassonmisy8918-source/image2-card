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
use App\Support\ApiContract;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminOperationController extends Controller
{
    public function generationTasks(Request $request): array
    {
        $query = GenerationTask::query()->with(['imageType', 'upload', 'generatedImages']);
        $this->applyGenerationTaskFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (GenerationTask $task): array => $this->formatGenerationTask($task))
            ->toArray());
    }

    public function generationTask(GenerationTask $generationTask): array
    {
        return $this->success([
            'task' => $this->formatGenerationTask($generationTask->load(['imageType', 'upload', 'generatedImages', 'resultActions'])),
        ]);
    }

    public function exportGenerationTasks(Request $request): StreamedResponse
    {
        $query = GenerationTask::query()->with(['imageType', 'upload', 'generatedImages']);
        $this->applyGenerationTaskFilters($query, $request);

        $rows = $query
            ->latest()
            ->limit(5000)
            ->get()
            ->map(function (GenerationTask $task): array {
                $data = $this->formatGenerationTask($task);

                return [
                    'id' => $data['id'] ?? '',
                    'user_id' => $data['user_id'] ?? '',
                    'image_type_id' => $data['image_type_id'] ?? '',
                    'image_type_name' => $data['image_type_name'] ?? '',
                    'upload_id' => $data['upload_id'] ?? '',
                    'provider_config_id' => $data['ai_provider_config_id'] ?? '',
                    'status' => $data['status'] ?? '',
                    'diamonds_cost' => $data['diamonds_cost'] ?? '',
                    'generate_count' => $data['count'] ?? '',
                    'generated_images_count' => count($data['generated_images'] ?? []),
                    'prompt_snapshot' => $data['prompt'] ?? '',
                    'failure_reason' => $data['failure_reason'] ?? '',
                    'request_payload' => $data['input_payload'] ?? '',
                    'response_payload' => $data['response_payload'] ?? '',
                    'queued_at' => $data['queued_at'] ?? '',
                    'started_at' => $data['started_at'] ?? '',
                    'finished_at' => $data['completed_at'] ?? '',
                    'refunded_at' => $data['refunded_at'] ?? '',
                    'created_at' => $data['created_at'] ?? '',
                    'updated_at' => $data['updated_at'] ?? '',
                ];
            });

        return $this->csvDownload('generation-tasks-' . now()->format('YmdHis') . '.csv', [
            'ID',
            'User ID',
            'Image Type ID',
            'Image Type Name',
            'Upload ID',
            'Provider Config ID',
            'Status',
            'Diamonds Cost',
            'Generate Count',
            'Generated Images Count',
            'Prompt Snapshot',
            'Failure Reason',
            'Request Payload',
            'Response Payload',
            'Queued At',
            'Started At',
            'Finished At',
            'Refunded At',
            'Created At',
            'Updated At',
        ], $rows);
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

        if ($request->filled('source_id')) {
            $query->where('source_id', (int) $request->query('source_id'));
        }

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (RewardRecord $record): array => $this->formatRewardRecord($record))
            ->toArray());
    }

    public function exportRewardRecords(Request $request): StreamedResponse
    {
        $query = RewardRecord::query();
        $this->applyCommonFilters($query, $request, ['source_type']);

        if ($request->filled('type')) {
            $query->where('type', (string) $request->query('type'));
        }

        if ($request->filled('source_type')) {
            $query->where('source_type', (string) $request->query('source_type'));
        }

        if ($request->filled('source_id')) {
            $query->where('source_id', (int) $request->query('source_id'));
        }

        $rows = $query
            ->latest()
            ->limit(5000)
            ->get()
            ->map(function (RewardRecord $record): array {
                $data = $this->formatRewardRecord($record);

                return [
                    'id' => $data['id'] ?? '',
                    'user_id' => $data['user_id'] ?? '',
                    'type' => $data['type'] ?? '',
                    'diamonds' => $data['diamonds'] ?? '',
                    'status' => $data['status'] ?? '',
                    'source_type' => $data['source_type'] ?? '',
                    'source_id' => $data['source_id'] ?? '',
                    'failure_reason' => $data['failure_reason'] ?? '',
                    'claimed_at' => $data['claimed_at'] ?? '',
                    'created_at' => $data['created_at'] ?? '',
                ];
            });

        return $this->csvDownload('reward-records-' . now()->format('YmdHis') . '.csv', [
            'ID',
            '用户ID',
            '奖励类型',
            '钻石',
            '状态',
            '来源类型',
            '来源ID',
            '失败原因',
            '发放时间',
            '创建时间',
        ], $rows);
    }

    public function aiCallLogs(Request $request): array
    {
        $query = AiCallLog::query()->with('providerConfig');
        $this->applyAiCallLogFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (AiCallLog $log): array => $this->formatAiCallLog($log))
            ->toArray());
    }

    public function aiCallLog(AiCallLog $aiCallLog): array
    {
        return $this->success([
            'log' => $this->formatAiCallLog($aiCallLog->load('providerConfig')),
        ]);
    }

    public function exportAiCallLogs(Request $request): StreamedResponse
    {
        $query = AiCallLog::query()->with('providerConfig');
        $this->applyAiCallLogFilters($query, $request);

        $rows = $query
            ->latest()
            ->limit(5000)
            ->get()
            ->map(function (AiCallLog $log): array {
                $data = $this->formatAiCallLog($log);

                return [
                    'id' => $data['id'] ?? '',
                    'generation_task_id' => $data['generation_task_id'] ?? '',
                    'ai_provider_config_id' => $data['ai_provider_config_id'] ?? '',
                    'provider_name' => $data['provider_name'] ?? '',
                    'model' => $data['model'] ?? '',
                    'endpoint_path' => $data['endpoint_path'] ?? '',
                    'request_id' => $data['request_id'] ?? '',
                    'status' => $data['status'] ?? '',
                    'http_status' => $data['http_status'] ?? '',
                    'latency_ms' => $data['latency_ms'] ?? '',
                    'error_message' => $data['error_message'] ?? '',
                    'request_payload' => $data['request_payload'] ?? '',
                    'response_payload' => $data['response_payload'] ?? '',
                    'created_at' => $data['created_at'] ?? '',
                    'updated_at' => $data['updated_at'] ?? '',
                ];
            });

        return $this->csvDownload('ai-call-logs-' . now()->format('YmdHis') . '.csv', [
            'ID',
            'Generation Task ID',
            'AI Provider Config ID',
            'Provider Name',
            'Model',
            'Endpoint Path',
            'Request ID',
            'Status',
            'HTTP Status',
            'Latency MS',
            'Error Message',
            'Request Payload',
            'Response Payload',
            'Created At',
            'Updated At',
        ], $rows);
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

        if ($request->filled('target_type') || $request->filled('type')) {
            $query->where('target_type', (string) ($request->query('target_type') ?? $request->query('type')));
        }

        if ($request->filled('target_id')) {
            $query->where('target_id', (int) $request->query('target_id'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (AdminOperationLog $log): array => $this->formatAdminOperationLog($log))
            ->toArray());
    }

    public function adminOperationLog(AdminOperationLog $adminOperationLog): array
    {
        return $this->success(['log' => $this->formatAdminOperationLog($adminOperationLog)]);
    }

    public function exportAdminOperationLogs(Request $request): StreamedResponse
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

        if ($request->filled('target_type') || $request->filled('type')) {
            $query->where('target_type', (string) ($request->query('target_type') ?? $request->query('type')));
        }

        if ($request->filled('target_id')) {
            $query->where('target_id', (int) $request->query('target_id'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        $rows = $query
            ->latest()
            ->limit(5000)
            ->get()
            ->map(static fn (AdminOperationLog $log): array => [
                'id' => $log->id,
                'admin_user_id' => $log->admin_user_id,
                'action' => $log->action,
                'target_type' => $log->target_type,
                'target_id' => $log->target_id,
                'ip' => $log->ip,
                'payload' => $log->payload,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return $this->csvDownload('admin-operation-logs-' . now()->format('YmdHis') . '.csv', [
            'ID',
            '管理员ID',
            '动作',
            '目标类型',
            '目标ID',
            'IP',
            'Payload',
            '创建时间',
        ], $rows);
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

    public function cancelGenerationTask(
        GenerationTask $generationTask,
        Request $request,
        GenerationService $generation,
        AdminOperationLogService $log,
    ): array {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $reason = $data['reason'] ?? 'Admin cancelled pending generation task.';
        $task = $generation->cancel($generationTask, $reason);
        $log->record($request, 'generation_tasks.cancel', 'generation_task', (int) $generationTask->id, [
            'reason' => $reason,
        ]);

        return $this->success(['task' => $this->formatGenerationTask($task->refresh()->load(['imageType', 'upload', 'generatedImages']))]);
    }

    public function batchCancelGenerationTasks(
        Request $request,
        GenerationService $generation,
        AdminOperationLogService $log,
    ): array {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'min:1'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $ids = array_values(array_unique(array_map('intval', $data['ids'])));
        $reason = trim((string) ($data['reason'] ?? ''));
        $cancelReason = $reason !== '' ? $reason : 'Admin batch cancelled pending generation tasks.';
        $tasksById = GenerationTask::query()
            ->whereIn('id', $ids)
            ->get()
            ->keyBy('id');

        $succeeded = [];
        $failed = [];

        foreach ($ids as $id) {
            /** @var GenerationTask|null $task */
            $task = $tasksById->get($id);
            if (! $task instanceof GenerationTask) {
                $failed[] = [
                    'id' => $id,
                    'reason' => 'not_found',
                ];
                continue;
            }

            $previousStatus = (string) $task->status;
            if (! in_array($previousStatus, ['pending', 'queued'], true)) {
                $failed[] = [
                    'id' => (int) $task->id,
                    'reason' => 'invalid_status',
                    'status' => $previousStatus,
                ];
                continue;
            }

            try {
                $cancelled = $generation->cancel($task, $cancelReason);
            } catch (ValidationException $exception) {
                $errors = $exception->errors();
                $failed[] = [
                    'id' => (int) $task->id,
                    'reason' => 'invalid_status',
                    'status' => $previousStatus,
                    'message' => $errors['task'][0] ?? 'Task could not be cancelled.',
                ];
                continue;
            } catch (\Throwable) {
                $failed[] = [
                    'id' => (int) $task->id,
                    'reason' => 'cancel_failed',
                    'status' => $previousStatus,
                ];
                continue;
            }

            $succeeded[] = [
                'id' => (int) $cancelled->id,
                'previous_status' => $previousStatus,
                'next_status' => (string) $cancelled->status,
                'previousStatus' => $previousStatus,
                'nextStatus' => (string) $cancelled->status,
            ];
        }

        $log->record($request, 'generation_tasks.cancel.batch', 'generation_task', null, [
            'ids' => $ids,
            'reason' => $cancelReason,
            'succeeded_count' => count($succeeded),
            'failed_count' => count($failed),
            'failed' => $failed,
        ]);

        return $this->success([
            'succeeded' => $succeeded,
            'failed' => $failed,
            'summary' => [
                'requested' => count($ids),
                'succeeded' => count($succeeded),
                'failed' => count($failed),
            ],
        ]);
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

    private function applyGenerationTaskFilters($query, Request $request): void
    {
        $this->applyCommonFilters($query, $request, ['id', 'failure_reason', 'prompt_snapshot']);

        if ($request->filled('image_type_id')) {
            $query->where('image_type_id', (int) $request->query('image_type_id'));
        }
    }

    private function applyAiCallLogFilters($query, Request $request): void
    {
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
                $inner->where('error_message', 'like', '%' . $keyword . '%')
                    ->orWhere('request_id', 'like', '%' . $keyword . '%');
                if (is_numeric($keyword)) {
                    $inner->orWhere('generation_task_id', (int) $keyword);
                }
            });
        }
    }

    private function formatGenerationTask(GenerationTask $task): array
    {
        return ApiContract::generationTask($task);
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
            'generationTaskId' => $log->generation_task_id,
            'providerConfigId' => $log->ai_provider_config_id,
            'requestId' => $log->request_id,
            'latencyMs' => $log->latency_ms,
            'requestPayload' => $log->request_payload,
            'responsePayload' => $log->response_payload,
            'errorMessage' => $log->error_message,
            'createdAt' => $log->created_at?->toIso8601String(),
            'updatedAt' => $log->updated_at?->toIso8601String(),
        ]);
    }

    private function formatAdminOperationLog(AdminOperationLog $log): array
    {
        $payload = is_array($log->payload) ? $log->payload : [];
        $admin = is_array($payload['admin'] ?? null) ? $payload['admin'] : null;
        $input = $payload['input'] ?? null;
        $inputKeys = is_array($input) ? array_slice(array_keys($input), 0, 20) : [];
        $summary = [
            'method' => $payload['method'] ?? null,
            'path' => $payload['path'] ?? null,
            'has_input' => is_array($input) ? $input !== [] : $input !== null,
            'input_keys' => $inputKeys,
        ];

        return array_merge($log->toArray(), [
            'admin' => $admin,
            'method' => $payload['method'] ?? null,
            'path' => $payload['path'] ?? null,
            'user_agent' => $payload['user_agent'] ?? null,
            'input_payload' => $input,
            'payload_summary' => $summary,
            'adminUserId' => $log->admin_user_id,
            'targetType' => $log->target_type,
            'targetId' => $log->target_id,
            'userAgent' => $payload['user_agent'] ?? null,
            'inputPayload' => $input,
            'payloadSummary' => $summary,
            'createdAt' => $log->created_at?->toIso8601String(),
        ]);
    }
}

