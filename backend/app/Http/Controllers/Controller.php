<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Routing\Controller as BaseController;

class Controller extends BaseController
{
    use AuthorizesRequests;
    use ValidatesRequests;

    protected function success(array $data = [], string $message = 'ok'): array
    {
        return [
            'code' => 0,
            'message' => $message,
            'data' => $data,
        ];
    }

    protected function accepted(array $data = [], string $message = 'accepted'): array
    {
        return [
            'code' => 0,
            'message' => $message,
            'data' => $data,
        ];
    }
}
