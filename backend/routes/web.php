<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;

Route::get('/', static function (): array {
    return [
        'service' => config('app.name', 'images2-pro-backend'),
        'status' => 'ok',
        'environment' => app()->environment(),
        'health_url' => '/up',
        'api_groups' => [
            'miniapp' => '/api',
            'admin' => '/admin',
            'wechat_pay_notify' => '/api/wechat-pay/notify',
            'wechat_pay_refund_notify' => '/api/wechat-pay/refund-notify',
        ],
        'checked_at' => now()->toIso8601String(),
    ];
});
