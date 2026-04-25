<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Services\ConfigService;

class AppConfigController extends Controller
{
    public function show(ConfigService $config): array
    {
        return $this->success($config->publicMiniappConfig());
    }
}
