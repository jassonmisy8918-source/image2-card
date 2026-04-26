<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\GeneratedImage;
use App\Models\GenerationResultAction;
use App\Models\GenerationTask;
use App\Models\ImageType;
use App\Models\Upload;
use App\Services\GenerationService;
use App\Support\ApiContract;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class GenerationController extends Controller
{
    public function store(Request $request, GenerationService $generation): array
    {
        $data = $request->validate([
            'image_type_id' => ['required', 'integer'],
            'upload_id' => ['nullable', 'integer'],
            'input_params' => ['nullable', 'array'],
            'input_params.count' => ['nullable', 'integer', 'in:1,2,4'],
        ]);

        $imageType = ImageType::query()->findOrFail($data['image_type_id']);
        if (! $imageType->is_enabled) {
            abort(404);
        }

        $upload = isset($data['upload_id']) ? Upload::query()->findOrFail($data['upload_id']) : null;

        if ($upload !== null && (int) $upload->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $task = $generation->create($request->user(), $imageType, $upload, $data);

        return $this->accepted(['task' => ApiContract::generationTask($task->load(['imageType', 'upload', 'generatedImages']))]);
    }

    public function show(Request $request, GenerationTask $generationTask): array
    {
        if ((int) $generationTask->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        return $this->success(['task' => ApiContract::generationTask($generationTask->load(['imageType', 'upload', 'generatedImages']))]);
    }

    public function retry(Request $request, GenerationTask $generationTask, GenerationService $generation): array
    {
        if ((int) $generationTask->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $task = $generation->retry($generationTask);

        return $this->accepted(['task' => ApiContract::generationTask($task->load(['imageType', 'upload', 'generatedImages']))]);
    }

    public function cancel(Request $request, GenerationTask $generationTask, GenerationService $generation): array
    {
        if ((int) $generationTask->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $task = $generation->cancel($generationTask, $data['reason'] ?? 'User cancelled.');

        return $this->success(['task' => ApiContract::generationTask($task->load(['imageType', 'upload', 'generatedImages']))]);
    }

    public function recordAction(Request $request, GenerationTask $generationTask): array
    {
        if ((int) $generationTask->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        if (! in_array((string) $generationTask->status, ['succeeded', 'done'], true)) {
            throw ValidationException::withMessages([
                'task' => 'Only completed generation tasks can record result actions.',
            ]);
        }

        $data = $request->validate([
            'action' => ['required', 'string', 'in:save,share,copy,copy_task,copy_prompt,preview,regenerate'],
            'generated_image_id' => ['nullable', 'integer'],
            'generatedImageId' => ['nullable', 'integer'],
            'result_index' => ['nullable', 'integer', 'min:0', 'max:99'],
            'resultIndex' => ['nullable', 'integer', 'min:0', 'max:99'],
            'channel' => ['nullable', 'string', 'max:64'],
            'scene' => ['nullable', 'string', 'max:64'],
            'client_event_id' => ['nullable', 'string', 'max:128'],
            'clientEventId' => ['nullable', 'string', 'max:128'],
            'metadata' => ['nullable', 'array'],
            'metadata.status' => ['nullable', 'string', 'max:32'],
            'metadata.imageCount' => ['nullable', 'integer', 'min:0', 'max:99'],
            'metadata.source' => ['nullable', 'string', 'max:64'],
            'metadata.index' => ['nullable', 'integer', 'min:0', 'max:99'],
            'metadata.promptLength' => ['nullable', 'integer', 'min:0', 'max:20000'],
            'metadata.imageTypeId' => ['nullable'],
        ]);

        $generatedImageId = $data['generated_image_id'] ?? $data['generatedImageId'] ?? null;
        $metadata = $this->sanitizeActionMetadata($data['metadata'] ?? []);
        $resultIndex = $data['result_index'] ?? $data['resultIndex'] ?? $metadata['index'] ?? null;
        if ($generatedImageId !== null) {
            GeneratedImage::query()
                ->whereKey((int) $generatedImageId)
                ->where('generation_task_id', $generationTask->id)
                ->where('user_id', $request->user()->id)
                ->firstOrFail();
        }

        $action = GenerationResultAction::query()->create([
            'generation_task_id' => $generationTask->id,
            'user_id' => $request->user()->id,
            'generated_image_id' => $generatedImageId,
            'action' => $data['action'],
            'result_index' => $resultIndex,
            'channel' => $data['channel'] ?? null,
            'scene' => $data['scene'] ?? null,
            'client_event_id' => $data['client_event_id'] ?? $data['clientEventId'] ?? null,
            'metadata' => $metadata === [] ? null : $metadata,
            'ip' => mb_substr((string) $request->ip(), 0, 45),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
        ]);

        return $this->success(['action' => ApiContract::generationResultAction($action)], 'recorded');
    }

    public function destroy(Request $request, GenerationTask $generationTask, GenerationService $generation): array
    {
        if ((int) $generationTask->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $generation->deleteForUser($generationTask);

        return $this->success();
    }

    /**
     * Keep analytics metadata useful without storing arbitrary client payloads.
     *
     * @param array<string, mixed> $metadata
     * @return array<string, bool|int|string>
     */
    private function sanitizeActionMetadata(array $metadata): array
    {
        $safe = [];
        foreach (['status', 'source', 'imageTypeId'] as $key) {
            if (isset($metadata[$key]) && is_scalar($metadata[$key])) {
                $safe[$key] = mb_substr((string) $metadata[$key], 0, 128);
            }
        }

        foreach (['imageCount', 'index', 'promptLength'] as $key) {
            if (isset($metadata[$key]) && is_numeric($metadata[$key])) {
                $safe[$key] = (int) $metadata[$key];
            }
        }

        return $safe;
    }
}
