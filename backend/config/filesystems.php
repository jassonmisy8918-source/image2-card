<?php

declare(strict_types=1);

return [
    'default' => env('FILESYSTEM_DISK', 'local'),
    'disks' => [
        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'throw' => false,
        ],
        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => env('APP_URL') . '/storage',
            'visibility' => 'public',
            'throw' => false,
        ],
        'cos' => [
            'driver' => 's3',
            'key' => env('COS_SECRET_ID'),
            'secret' => env('COS_SECRET_KEY'),
            'region' => env('COS_DEFAULT_REGION'),
            'bucket' => env('COS_DEFAULT_BUCKET'),
            'url' => env('COS_CDN_BASE_URL'),
            'endpoint' => env('COS_ENDPOINT'),
            'use_path_style_endpoint' => false,
            'throw' => false,
        ],
    ],
];
