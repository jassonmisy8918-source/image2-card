<?php

declare(strict_types=1);

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use App\Http\Middleware\AuthenticateAdmin;
use App\Http\Middleware\AuthenticateUser;

if (class_exists(Application::class)) {
    return Application::configure(basePath: dirname(__DIR__))
        ->withRouting(
            web: __DIR__ . '/../routes/web.php',
            api: __DIR__ . '/../routes/api.php',
            apiPrefix: '',
            commands: __DIR__ . '/../routes/console.php',
            health: '/up',
        )
        ->withMiddleware(static function (Middleware $middleware): void {
            $middleware->alias([
                'admin.auth' => AuthenticateAdmin::class,
                'user.auth' => AuthenticateUser::class,
            ]);
        })
        ->withExceptions(static function (Exceptions $exceptions): void {
            // Register domain-specific exception mapping after the real Laravel app is installed.
        })
        ->create();
}

return [
    'status' => 'placeholder',
    'message' => 'Install Laravel dependencies to activate the bootstrap application.',
];
