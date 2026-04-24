<?php

declare(strict_types=1);

namespace App\Services;

class CosStorageService
{
    public function storeUserUpload(int $userId, mixed $file): array
    {
        return [
            'user_id' => $userId,
            'url' => 'https://cos.example.com/pending-upload.jpg',
            'cos_key' => 'uploads/pending-upload.jpg',
            'file' => $file,
        ];
    }

    public function storeGeneratedImage(int $taskId, string $binaryOrUrl): array
    {
        return [
            'generation_task_id' => $taskId,
            'url' => $binaryOrUrl,
            'cos_key' => 'generated/pending-output.jpg',
        ];
    }
}

