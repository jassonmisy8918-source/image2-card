<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AiCallLog;
use App\Models\AiProviderConfig;
use App\Models\GenerationTask;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class AiProviderService
{
    public function enabledProvider(): AiProviderConfig
    {
        $provider = AiProviderConfig::query()->where('is_enabled', true)->latest('id')->first();

        if (! $provider) {
            throw new RuntimeException('No enabled AI provider config.');
        }

        return $provider;
    }

    public function generate(GenerationTask $task): array
    {
        $provider = $this->enabledProvider();
        $apiKey = $this->decryptApiKey($provider);
        $task->loadMissing('imageType', 'upload');

        $requestPayload = $this->buildRequestPayload($task, $provider);
        $startedAt = microtime(true);
        $responsePayload = null;
        $requestId = null;
        $failureLogged = false;

        try {
            $response = $this->pendingRequest($provider, $apiKey)
                ->post($this->endpointUrl($provider), $requestPayload);

            $latencyMs = (int) round((microtime(true) - $startedAt) * 1000);
            $decodedPayload = $response->json();
            $responsePayload = is_array($decodedPayload) ? $decodedPayload : null;
            $requestId = $response->header('x-request-id')
                ?: (is_array($decodedPayload) ? ($decodedPayload['id'] ?? null) : null);

            if ($response->failed()) {
                $this->logCall($task, $provider, 'failed', $latencyMs, $requestPayload, $responsePayload, $requestId, $response->body(), $response->status());
                $failureLogged = true;
                throw new RuntimeException('AI provider returned HTTP ' . $response->status() . '.');
            }

            if (! is_array($decodedPayload)) {
                $this->logCall($task, $provider, 'failed', $latencyMs, $requestPayload, null, $requestId, 'AI provider returned invalid JSON.', $response->status());
                $failureLogged = true;
                throw new RuntimeException('AI provider returned invalid JSON.');
            }

            $images = $this->extractImages($responsePayload);
            if ($images === []) {
                $this->logCall($task, $provider, 'failed', $latencyMs, $requestPayload, $responsePayload, $requestId, 'AI provider returned no images.', $response->status());
                $failureLogged = true;
                throw new RuntimeException('AI provider returned no images.');
            }

            $this->logCall($task, $provider, 'succeeded', $latencyMs, $requestPayload, $responsePayload, $requestId, null, $response->status());

            $task->forceFill(['ai_provider_config_id' => $provider->id])->save();

            return [
                'provider_id' => $provider->id,
                'model' => $provider->model,
                'images' => $images,
                'raw' => $responsePayload,
            ];
        } catch (Throwable $exception) {
            if (! $failureLogged) {
                $this->logCall(
                    $task,
                    $provider,
                    'failed',
                    (int) round((microtime(true) - $startedAt) * 1000),
                    $requestPayload,
                    null,
                    $requestId,
                    $exception->getMessage(),
                );
            }

            throw $exception instanceof RuntimeException
                ? $exception
                : new RuntimeException('AI provider request failed: ' . $exception->getMessage(), 0, $exception);
        }
    }

    private function decryptApiKey(AiProviderConfig $provider): string
    {
        if (empty($provider->api_key_encrypted)) {
            throw new RuntimeException('AI provider API key is not configured.');
        }

        return Crypt::decryptString((string) $provider->api_key_encrypted);
    }

    private function pendingRequest(AiProviderConfig $provider, string $apiKey): PendingRequest
    {
        $request = Http::acceptJson()
            ->asJson()
            ->withToken($apiKey)
            ->timeout(max(1, (int) $provider->timeout_seconds));

        $headers = is_array($provider->extra) && is_array($provider->extra['headers'] ?? null)
            ? $provider->extra['headers']
            : [];

        $safeHeaders = [];
        foreach ($headers as $name => $value) {
            if (is_string($name) && is_scalar($value) && strtolower($name) !== 'authorization') {
                $safeHeaders[$name] = (string) $value;
            }
        }

        if ($safeHeaders !== []) {
            $request = $request->withHeaders($safeHeaders);
        }

        $retryTimes = max(0, (int) $provider->retry_times);

        return $retryTimes > 0 ? $request->retry($retryTimes, 200) : $request;
    }

    private function endpointUrl(AiProviderConfig $provider): string
    {
        $baseUrl = rtrim((string) $provider->base_url, '/');
        $path = '/' . ltrim((string) $provider->endpoint_path, '/');

        if (str_ends_with($baseUrl, '/v1') && str_starts_with($path, '/v1/')) {
            $path = substr($path, 3);
        }

        return $baseUrl . $path;
    }

    private function buildRequestPayload(GenerationTask $task, AiProviderConfig $provider): array
    {
        $extra = is_array($provider->extra) ? $provider->extra : [];
        $defaultPayload = is_array($extra['default_payload'] ?? null) ? $extra['default_payload'] : [];
        $outputParams = is_array($task->imageType?->output_params) ? $task->imageType->output_params : [];
        $inputParams = is_array($task->request_payload['input_params'] ?? null) ? $task->request_payload['input_params'] : [];

        $payload = array_replace_recursive($defaultPayload, $outputParams, $inputParams);
        $payload['model'] = $payload['model'] ?? (string) $provider->model;
        $payload['prompt'] = $payload['prompt'] ?? (string) $task->prompt_snapshot;

        if ($task->upload !== null && is_string($task->upload->url) && $task->upload->url !== '') {
            $imageUrlField = is_string($extra['image_url_field'] ?? null) ? $extra['image_url_field'] : 'image_url';
            $payload[$imageUrlField] = $payload[$imageUrlField] ?? $task->upload->url;
        }

        return $payload;
    }

    /**
     * @return array<int, mixed>
     */
    private function extractImages(array $payload): array
    {
        $candidates = [];

        foreach (['images', 'data', 'output'] as $key) {
            if (isset($payload[$key])) {
                $this->appendImageCandidates($payload[$key], $candidates);
            }
        }

        $images = [];
        foreach ($candidates as $candidate) {
            $normalized = $this->normalizeImageCandidate($candidate);
            if ($normalized !== null) {
                $images[] = $normalized;
            }
        }

        return $images;
    }

    private function appendImageCandidates(mixed $source, array &$candidates): void
    {
        if (is_string($source) && $source !== '') {
            $candidates[] = $source;

            return;
        }

        if (! is_array($source)) {
            return;
        }

        if ($this->looksLikeImageCandidate($source)) {
            $candidates[] = $source;

            return;
        }

        foreach ($source as $item) {
            $this->appendImageCandidates($item, $candidates);
        }
    }

    private function looksLikeImageCandidate(array $candidate): bool
    {
        foreach (['url', 'image_url', 'b64_json', 'b64', 'base64'] as $key) {
            if (isset($candidate[$key])) {
                return true;
            }
        }

        return false;
    }

    private function normalizeImageCandidate(mixed $candidate): mixed
    {
        if (is_string($candidate) && $candidate !== '') {
            return $candidate;
        }

        if (! is_array($candidate)) {
            return null;
        }

        foreach (['url', 'image_url', 'b64_json', 'b64', 'base64'] as $key) {
            if (isset($candidate[$key]) && is_string($candidate[$key]) && $candidate[$key] !== '') {
                return $candidate;
            }
        }

        return null;
    }

    private function logCall(
        GenerationTask $task,
        AiProviderConfig $provider,
        string $status,
        ?int $latencyMs,
        array $requestPayload,
        ?array $responsePayload,
        mixed $requestId = null,
        ?string $errorMessage = null,
        ?int $httpStatus = null,
    ): void {
        AiCallLog::query()->create([
            'generation_task_id' => $task->id,
            'ai_provider_config_id' => $provider->id,
            'request_id' => is_scalar($requestId) ? (string) $requestId : null,
            'status' => $status,
            'latency_ms' => $latencyMs,
            'http_status' => $httpStatus,
            'request_payload' => $requestPayload,
            'response_payload' => $responsePayload,
            'error_message' => $errorMessage,
        ]);
    }
}
