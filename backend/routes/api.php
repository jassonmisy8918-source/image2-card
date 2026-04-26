<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\AdminCatalogController;
use App\Http\Controllers\Admin\AdminConfigController;
use App\Http\Controllers\Admin\AdminHealthController;
use App\Http\Controllers\Admin\AdminLedgerController;
use App\Http\Controllers\Admin\AdminOperationController;
use App\Http\Controllers\Admin\AdminOrderController;
use App\Http\Controllers\Admin\AdminRewardRuleController;
use App\Http\Controllers\Admin\AdminSupportTicketController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\WechatPayNotifyController;
use App\Http\Controllers\Miniapp\AdRewardController;
use App\Http\Controllers\Miniapp\AppConfigController;
use App\Http\Controllers\Miniapp\CatalogController;
use App\Http\Controllers\Miniapp\GenerationController;
use App\Http\Controllers\Miniapp\InviteController;
use App\Http\Controllers\Miniapp\MeController;
use App\Http\Controllers\Miniapp\RechargeController;
use App\Http\Controllers\Miniapp\RewardRuleController;
use App\Http\Controllers\Miniapp\SupportTicketController;
use App\Http\Controllers\Miniapp\UploadController;
use App\Http\Controllers\Miniapp\WechatLoginController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(static function (): void {
    Route::post('wechat/login', [WechatLoginController::class, 'login']);
    Route::post('wechat-pay/notify', [WechatPayNotifyController::class, 'payment']);
    Route::post('wechat-pay/refund-notify', [WechatPayNotifyController::class, 'refund']);

    Route::get('miniapp/config', [AppConfigController::class, 'show']);
    Route::get('categories/tree', [CatalogController::class, 'categoryTree']);
    Route::get('image-types', [CatalogController::class, 'imageTypes']);
    Route::get('image-types/{imageType}', [CatalogController::class, 'imageType']);

    Route::middleware('user.auth')->group(static function (): void {
        Route::post('uploads', [UploadController::class, 'store']);
        Route::post('generations', [GenerationController::class, 'store']);
        Route::get('generations/{generationTask}', [GenerationController::class, 'show']);
        Route::post('generations/{generationTask}/retry', [GenerationController::class, 'retry']);
        Route::post('generations/{generationTask}/cancel', [GenerationController::class, 'cancel']);
        Route::post('generations/{generationTask}/actions', [GenerationController::class, 'recordAction']);
        Route::delete('generations/{generationTask}', [GenerationController::class, 'destroy']);

        Route::get('me/balance', [MeController::class, 'balance']);
        Route::get('me/diamond-ledgers', [MeController::class, 'diamondLedgers']);
        Route::get('me/generations', [MeController::class, 'generations']);
        Route::get('me/orders', [MeController::class, 'orders']);
        Route::get('me/recharge-records', [MeController::class, 'rechargeRecords']);
        Route::get('me/ad-reward-records', [MeController::class, 'adRewardRecords']);
        Route::get('me/invite-reward-records', [MeController::class, 'inviteRewardRecords']);
        Route::get('support-tickets', [SupportTicketController::class, 'index']);
        Route::post('support-tickets', [SupportTicketController::class, 'store']);
        Route::get('support-tickets/{supportTicket}', [SupportTicketController::class, 'show']);

        Route::get('recharge/packages', [RechargeController::class, 'index']);
        Route::post('recharge/orders', [RechargeController::class, 'store']);
        Route::get('recharge/orders/{paymentOrder}', [RechargeController::class, 'show']);
        Route::post('recharge/orders/{paymentOrder}/sync', [RechargeController::class, 'sync']);
        Route::get('ad-rewards/profile', [AdRewardController::class, 'profile']);
        Route::post('ad-rewards/claim', [AdRewardController::class, 'claim']);
        Route::get('invite/info', [InviteController::class, 'info']);
        Route::get('reward-rules', [RewardRuleController::class, 'index']);
        Route::get('reward-rules/profile', [RewardRuleController::class, 'index']);
        Route::get('reward-rules/{type}', [RewardRuleController::class, 'show']);
    });
});

Route::prefix('admin')->group(static function (): void {
    Route::post('login', [AdminAuthController::class, 'login']);

    Route::middleware('admin.auth')->group(static function (): void {
        Route::get('me', [AdminAuthController::class, 'me']);
        Route::post('logout', [AdminAuthController::class, 'logout']);
        Route::get('system/health', [AdminHealthController::class, 'show']);

        Route::get('categories', [AdminCatalogController::class, 'categories']);
        Route::post('categories', [AdminCatalogController::class, 'storeCategory']);
        Route::put('categories/{category}', [AdminCatalogController::class, 'updateCategory']);

        Route::get('image-types', [AdminCatalogController::class, 'imageTypes']);
        Route::post('image-types', [AdminCatalogController::class, 'storeImageType']);
        Route::put('image-types/{imageType}', [AdminCatalogController::class, 'updateImageType']);

        Route::get('configs/ai-provider', [AdminConfigController::class, 'aiProvider']);
        Route::put('configs/ai-provider', [AdminConfigController::class, 'updateAiProvider']);
        Route::get('configs/cos', [AdminConfigController::class, 'cos']);
        Route::put('configs/cos', [AdminConfigController::class, 'updateCos']);
        Route::get('configs/wechat-miniapp', [AdminConfigController::class, 'wechatMiniapp']);
        Route::put('configs/wechat-miniapp', [AdminConfigController::class, 'updateWechatMiniapp']);
        Route::get('configs/wechat-pay', [AdminConfigController::class, 'wechatPay']);
        Route::put('configs/wechat-pay', [AdminConfigController::class, 'updateWechatPay']);
        Route::get('configs/wechat-ad', [AdminConfigController::class, 'wechatAd']);
        Route::put('configs/wechat-ad', [AdminConfigController::class, 'updateWechatAd']);
        Route::get('configs/miniapp', [AdminConfigController::class, 'miniapp']);
        Route::put('configs/miniapp', [AdminConfigController::class, 'updateMiniapp']);

        Route::get('reward-rules', [AdminRewardRuleController::class, 'index']);
        Route::get('reward-rules/{type}', [AdminRewardRuleController::class, 'show']);
        Route::put('reward-rules/{type}', [AdminRewardRuleController::class, 'update']);

        Route::get('orders', [AdminOrderController::class, 'index']);
        Route::get('orders/export', [AdminOrderController::class, 'export']);
        Route::get('orders/{paymentOrder}', [AdminOrderController::class, 'show']);
        Route::post('orders/{paymentOrder}/sync', [AdminOrderController::class, 'sync']);
        Route::post('orders/{paymentOrder}/close', [AdminOrderController::class, 'close']);
        Route::post('orders/{paymentOrder}/refund', [AdminOrderController::class, 'refund']);
        Route::post('orders/{paymentOrder}/refund/query', [AdminOrderController::class, 'queryRefund']);
        Route::get('recharge-packages', [AdminOrderController::class, 'packages']);
        Route::get('recharge-packages/export', [AdminOrderController::class, 'exportPackages']);
        Route::get('recharge-packages/{rechargePackage}', [AdminOrderController::class, 'showPackage']);
        Route::post('recharge-packages', [AdminOrderController::class, 'storePackage']);
        Route::put('recharge-packages/{rechargePackage}', [AdminOrderController::class, 'updatePackage']);
        Route::post('configs/wechat-pay/download-certificate', [AdminConfigController::class, 'downloadWechatPayCertificate']);
        Route::get('generation-tasks', [AdminOperationController::class, 'generationTasks']);
        Route::get('generation-tasks/export', [AdminOperationController::class, 'exportGenerationTasks']);
        Route::post('generation-tasks/cancel/batch', [AdminOperationController::class, 'batchCancelGenerationTasks']);
        Route::get('generation-tasks/{generationTask}', [AdminOperationController::class, 'generationTask']);
        Route::post('generation-tasks/{generationTask}/retry', [AdminOperationController::class, 'retryGenerationTask']);
        Route::post('generation-tasks/{generationTask}/cancel', [AdminOperationController::class, 'cancelGenerationTask']);
        Route::post('generation-tasks/{generationTask}/refund', [AdminOperationController::class, 'refundGenerationTask']);
        Route::get('reward-records', [AdminOperationController::class, 'rewardRecords']);
        Route::get('reward-records/export', [AdminOperationController::class, 'exportRewardRecords']);
        Route::get('ai-call-logs', [AdminOperationController::class, 'aiCallLogs']);
        Route::get('ai-call-logs/export', [AdminOperationController::class, 'exportAiCallLogs']);
        Route::get('ai-call-logs/{aiCallLog}', [AdminOperationController::class, 'aiCallLog']);
        Route::get('admin-operation-logs', [AdminOperationController::class, 'adminOperationLogs']);
        Route::get('admin-operation-logs/export', [AdminOperationController::class, 'exportAdminOperationLogs']);
        Route::get('admin-operation-logs/{adminOperationLog}', [AdminOperationController::class, 'adminOperationLog']);
        Route::get('support-tickets', [AdminSupportTicketController::class, 'index']);
        Route::get('support-tickets/{supportTicket}', [AdminSupportTicketController::class, 'show']);
        Route::put('support-tickets/{supportTicket}', [AdminSupportTicketController::class, 'update']);
        Route::get('diamond-ledgers', [AdminLedgerController::class, 'index']);
        Route::get('diamond-ledgers/export', [AdminLedgerController::class, 'export']);
        Route::get('users', [AdminUserController::class, 'index']);
        Route::get('users/export', [AdminUserController::class, 'export']);
        Route::post('users/status/batch', [AdminUserController::class, 'batchUpdateStatus']);
        Route::get('users/{user}', [AdminUserController::class, 'show']);
        Route::put('users/{user}/status', [AdminUserController::class, 'updateStatus']);
        Route::post('users/{user}/diamonds/adjust', [AdminUserController::class, 'adjustDiamonds']);
    });
});
