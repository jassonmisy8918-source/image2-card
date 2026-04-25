<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class RouteSkeletonTest extends TestCase
{
    public function test_required_routes_are_registered(): void
    {
        $required = [
            'api/wechat/login',
            'api/miniapp/config',
            'api/categories/tree',
            'api/image-types',
            'api/uploads',
            'api/generations',
            'api/me/balance',
            'api/recharge/packages',
            'api/recharge/orders',
            'api/ad-rewards/profile',
            'api/ad-rewards/claim',
            'api/invite/info',
            'admin/login',
            'admin/me',
            'admin/logout',
            'admin/categories',
            'admin/image-types',
            'admin/configs/ai-provider',
            'admin/configs/cos',
            'admin/configs/wechat-pay',
            'admin/configs/wechat-ad',
            'admin/configs/miniapp',
            'admin/reward-rules/{type}',
            'admin/orders',
            'admin/orders/{paymentOrder}',
            'admin/orders/{paymentOrder}/refund',
            'admin/recharge-packages',
            'admin/recharge-packages/{rechargePackage}',
            'admin/generation-tasks',
            'admin/generation-tasks/{generationTask}',
            'admin/generation-tasks/{generationTask}/retry',
            'admin/generation-tasks/{generationTask}/refund',
            'admin/reward-records',
            'admin/ai-call-logs',
            'admin/diamond-ledgers',
            'admin/users',
        ];

        $registered = collect(Route::getRoutes())->map(static fn ($route) => $route->uri())->all();

        foreach ($required as $uri) {
            $this->assertContains($uri, $registered);
        }
    }
}
