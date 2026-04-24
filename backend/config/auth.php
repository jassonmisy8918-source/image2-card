<?php

declare(strict_types=1);

return [
    'defaults' => [
        'guard' => 'api',
        'passwords' => 'users',
    ],
    'admin_token_ttl_minutes' => (int) env('ADMIN_TOKEN_TTL_MINUTES', 10080),
    'user_token_ttl_minutes' => (int) env('USER_TOKEN_TTL_MINUTES', 43200),
    'guards' => [
        'api' => [
            'driver' => 'sanctum',
            'provider' => 'users',
        ],
        'admin' => [
            'driver' => 'session',
            'provider' => 'admin_users',
        ],
    ],
    'providers' => [
        'users' => [
            'driver' => 'eloquent',
            'model' => App\Models\User::class,
        ],
        'admin_users' => [
            'driver' => 'eloquent',
            'model' => App\Models\AdminUser::class,
        ],
    ],
    'passwords' => [
        'users' => [
            'provider' => 'users',
            'table' => 'password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],
    ],
    'password_timeout' => 10800,
];
