<?php

declare(strict_types=1);

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use App\Http\Middleware\AuthenticateAdmin;
use App\Http\Middleware\AuthenticateUser;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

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
            $exceptions->shouldRenderJsonWhen(static function (Request $request, Throwable $e): bool {
                return $request->is('api/*') || $request->is('admin/*') || $request->expectsJson();
            });

            $exceptions->respond(static function (Response $response, Throwable $e, Request $request): Response {
                if (! ($request->is('api/*') || $request->is('admin/*') || $request->expectsJson())) {
                    return $response;
                }

                $status = $response->getStatusCode();
                $payload = json_decode((string) $response->getContent(), true);
                $data = [];

                if ($e instanceof ValidationException) {
                    $data['errors'] = $e->errors();
                } elseif (is_array($payload) && array_key_exists('errors', $payload)) {
                    $data['errors'] = $payload['errors'];
                } elseif (is_array($payload) && array_key_exists('data', $payload) && $payload['data'] !== null) {
                    $data = is_array($payload['data']) ? $payload['data'] : ['value' => $payload['data']];
                }

                $fallbackMessage = Response::$statusTexts[$status] ?? 'Error';
                $message = is_array($payload) && is_string($payload['message'] ?? null)
                    ? $payload['message']
                    : ($e instanceof HttpExceptionInterface && $e->getMessage() !== ''
                        ? $e->getMessage()
                        : $fallbackMessage);

                return response()->json([
                    'code' => $status,
                    'message' => $message,
                    'data' => $data,
                ], $status);
            });
        })
        ->create();
}

return [
    'service' => 'images2-pro-backend',
    'status' => 'bootstrap_unavailable',
    'message' => 'Install Laravel dependencies to activate the bootstrap application.',
];
