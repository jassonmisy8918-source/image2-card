<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\CosStorageService;
use Illuminate\Http\Request;

class UploadController extends Controller
{
    public function store(Request $request, CosStorageService $storage): array
    {
        $request->validate([
            'file' => ['required', 'file', 'mimetypes:image/jpeg,image/png,image/webp,image/heic,image/heif', 'max:10240'],
        ]);

        return $this->accepted($storage->storeUserUpload((int) $request->user()?->id, $request->file('file')));
    }
}

