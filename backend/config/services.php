<?php

declare(strict_types=1);

return [
    'wechat' => [
        'miniapp' => [
            'appid' => env('WECHAT_MINIAPP_APPID'),
            'secret' => env('WECHAT_MINIAPP_SECRET'),
            'mock_login' => (bool) env('WECHAT_MINIAPP_MOCK_LOGIN', false),
        ],
        'pay' => [
            'appid' => env('WECHAT_PAY_APPID'),
            'mch_id' => env('WECHAT_PAY_MCH_ID'),
            'api_v3_key' => env('WECHAT_PAY_API_V3_KEY'),
            'serial_no' => env('WECHAT_PAY_CERT_SERIAL_NO'),
            'private_key' => env('WECHAT_PAY_PRIVATE_KEY'),
            'platform_certificate_path' => env('WECHAT_PAY_PLATFORM_CERTIFICATE_PATH'),
            'notify_url' => env('WECHAT_PAY_NOTIFY_URL'),
            'refund_notify_url' => env('WECHAT_PAY_REFUND_NOTIFY_URL'),
        ],
    ],
    'cos' => [
        'default_bucket' => env('COS_DEFAULT_BUCKET'),
        'default_region' => env('COS_DEFAULT_REGION'),
        'secret_id' => env('COS_SECRET_ID'),
        'secret_key' => env('COS_SECRET_KEY'),
        'cdn_base_url' => env('COS_CDN_BASE_URL'),
    ],
    'ai' => [
        'default_provider' => env('AI_DEFAULT_PROVIDER', 'openai'),
        'providers' => [
            'openai' => [
                'base_url' => env('AI_OPENAI_BASE_URL', 'https://api.openai.com/v1'),
                'api_key' => env('AI_OPENAI_API_KEY'),
                'model' => env('AI_OPENAI_MODEL', 'gpt-image-1'),
            ],
            'qwen' => [
                'base_url' => env('AI_QWEN_BASE_URL'),
                'api_key' => env('AI_QWEN_API_KEY'),
                'model' => env('AI_QWEN_MODEL'),
            ],
        ],
    ],
    'admin' => [
        'jwt_secret' => env('ADMIN_JWT_SECRET'),
    ],
];
