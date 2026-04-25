<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class RouteSkeletonTest extends TestCase
{
    public function test_root_route_returns_runtime_health_summary(): void
    {
        $this->getJson('/')
            ->assertOk()
            ->assertJsonPath('service', 'images2-pro-backend')
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('environment', 'testing')
            ->assertJsonPath('health_url', '/up')
            ->assertJsonPath('api_groups.miniapp', '/api')
            ->assertJsonPath('api_groups.admin', '/admin')
            ->assertJsonPath('api_groups.wechat_pay_refund_notify', '/api/wechat-pay/refund-notify');
    }

    public function test_required_routes_are_registered(): void
    {
        $required = [
            'api/wechat/login',
            'api/wechat-pay/notify',
            'api/wechat-pay/refund-notify',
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
            'admin/orders/export',
            'admin/orders/{paymentOrder}',
            'admin/orders/{paymentOrder}/refund',
            'admin/recharge-packages',
            'admin/recharge-packages/export',
            'admin/recharge-packages/{rechargePackage}',
            'admin/generation-tasks',
            'admin/generation-tasks/export',
            'admin/generation-tasks/{generationTask}',
            'admin/generation-tasks/{generationTask}/retry',
            'admin/generation-tasks/{generationTask}/refund',
            'admin/reward-records',
            'admin/reward-records/export',
            'admin/ai-call-logs',
            'admin/ai-call-logs/export',
            'admin/ai-call-logs/{aiCallLog}',
            'admin/admin-operation-logs',
            'admin/admin-operation-logs/export',
            'admin/diamond-ledgers',
            'admin/diamond-ledgers/export',
            'admin/users',
            'admin/users/export',
        ];

        $registered = collect(Route::getRoutes())->map(static fn ($route) => $route->uri())->all();

        foreach ($required as $uri) {
            $this->assertContains($uri, $registered);
        }

        $requiredMethods = [
            ['GET', 'admin/generation-tasks/export'],
            ['GET', 'admin/ai-call-logs/{aiCallLog}'],
            ['GET', 'admin/ai-call-logs/export'],
            ['GET', 'admin/users/export'],
            ['GET', 'admin/recharge-packages/{rechargePackage}'],
            ['GET', 'admin/recharge-packages/export'],
        ];

        $routes = collect(Route::getRoutes());
        foreach ($requiredMethods as [$method, $uri]) {
            $this->assertTrue(
                $routes->contains(static fn ($route): bool => $route->uri() === $uri && in_array($method, $route->methods(), true)),
                sprintf('Route [%s %s] is not registered.', $method, $uri),
            );
        }
    }
}
