<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\GenerationTask;
use App\Models\ImageType;
use App\Models\Upload;
use App\Services\GenerationService;
use App\Support\ApiContract;
use Illuminate\Http\Request;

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
}
