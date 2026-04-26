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
            'api/generations/{generationTask}/actions',
            'api/me/balance',
            'api/recharge/packages',
            'api/recharge/orders',
            'api/recharge/orders/{paymentOrder}',
            'api/recharge/orders/{paymentOrder}/sync',
            'api/support-tickets',
            'api/support-tickets/{supportTicket}',
            'api/ad-rewards/profile',
            'api/ad-rewards/claim',
            'api/invite/info',
            'api/reward-rules',
            'api/reward-rules/profile',
            'api/reward-rules/{type}',
            'admin/login',
            'admin/me',
            'admin/logout',
            'admin/system/health',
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
            'admin/generation-tasks/cancel/batch',
            'admin/generation-tasks/{generationTask}',
            'admin/generation-tasks/{generationTask}/retry',
            'admin/generation-tasks/{generationTask}/cancel',
            'admin/generation-tasks/{generationTask}/refund',
            'admin/reward-records',
            'admin/reward-records/export',
            'admin/ai-call-logs',
            'admin/ai-call-logs/export',
            'admin/ai-call-logs/{aiCallLog}',
            'admin/admin-operation-logs',
            'admin/admin-operation-logs/export',
            'admin/admin-operation-logs/{adminOperationLog}',
            'admin/support-tickets',
            'admin/support-tickets/{supportTicket}',
            'admin/diamond-ledgers',
            'admin/diamond-ledgers/export',
            'admin/users',
            'admin/users/export',
            'admin/users/status/batch',
            'admin/users/{user}/status',
        ];

        $registered = collect(Route::getRoutes())->map(static fn ($route) => $route->uri())->all();

        foreach ($required as $uri) {
            $this->assertContains($uri, $registered);
        }

        $requiredMethods = [
            ['GET', 'admin/system/health'],
            ['POST', 'api/generations/{generationTask}/actions'],
            ['GET', 'api/recharge/orders/{paymentOrder}'],
            ['POST', 'api/recharge/orders/{paymentOrder}/sync'],
            ['GET', 'api/reward-rules'],
            ['GET', 'api/reward-rules/profile'],
            ['GET', 'api/reward-rules/{type}'],
            ['GET', 'api/support-tickets'],
            ['POST', 'api/support-tickets'],
            ['GET', 'api/support-tickets/{supportTicket}'],
            ['GET', 'admin/generation-tasks/export'],
            ['POST', 'admin/generation-tasks/cancel/batch'],
            ['POST', 'admin/generation-tasks/{generationTask}/cancel'],
            ['GET', 'admin/ai-call-logs/{aiCallLog}'],
            ['GET', 'admin/ai-call-logs/export'],
            ['GET', 'admin/admin-operation-logs/{adminOperationLog}'],
            ['GET', 'admin/support-tickets'],
            ['GET', 'admin/support-tickets/{supportTicket}'],
            ['PUT', 'admin/support-tickets/{supportTicket}'],
            ['GET', 'admin/users/export'],
            ['POST', 'admin/users/status/batch'],
            ['PUT', 'admin/users/{user}/status'],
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
