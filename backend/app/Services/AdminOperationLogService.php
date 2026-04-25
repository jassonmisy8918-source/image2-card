<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AdminOperationLog;
use App\Models\AdminUser;
use Illuminate\Http\Request;

class AdminOperationLogService
{
    public function record(
        Request $request,
        string $action,
        ?string $targetType = null,
        ?int $targetId = null,
        array $payload = [],
    ): void {
        $admin = $request->attributes->get(AdminAuthService::REQUEST_ADMIN_USER);
        $requestContext = [
            'method' => $request->method(),
            'path' => $request->path(),
            'user_agent' => $request->userAgent(),
            'admin' => $admin instanceof AdminUser ? [
                'id' => $admin->id,
                'name' => $admin->name,
                'email' => $admin->email,
            ] : null,
        ];

        AdminOperationLog::query()->create([
            'admin_user_id' => $admin instanceof AdminUser ? $admin->id : null,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'payload' => array_merge($requestContext, [
                'input' => $payload === [] ? null : $payload,
            ]),
            'ip' => $request->ip(),
        ]);
    }
}
