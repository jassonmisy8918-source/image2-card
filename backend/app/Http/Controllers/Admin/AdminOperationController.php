<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiCallLog;
use App\Models\GenerationTask;
use App\Models\RewardRecord;

class AdminOperationController extends Controller
{
    public function generationTasks(): array
    {
        return $this->success(GenerationTask::query()->latest()->paginate(50)->toArray());
    }

    public function rewardRecords(): array
    {
        return $this->success(RewardRecord::query()->latest()->paginate(50)->toArray());
    }

    public function aiCallLogs(): array
    {
        return $this->success(AiCallLog::query()->latest()->paginate(50)->toArray());
    }
}

