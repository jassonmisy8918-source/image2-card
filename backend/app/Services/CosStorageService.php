<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\CosConfig;
use App\Models\GeneratedImage;
use App\Models\GenerationTask;
use App\Models\Upload;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class CosStorageService
{
    private const MAX_GENERATED_IMAGE_BYTES = 10_485_760;

    private const ALLOWED_GENERATED_IMAGE_MIME_TYPES = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif',
    ];

    public function storeUserUpload(int $userId, mixed $file): array
    {
        if ($userId <= 0) {
            throw new RuntimeException('Unauthenticated upload is not allowed.');
        }

        if (! $file instanceof UploadedFile) {
            throw new RuntimeException('Invalid upload file.');
        }

        $config = $this->resolveRuntimeConfig();
        $cosKey = $this->buildObjectKey(
            (string) $config['upload_dir'],
            'user-' . $userId,
            $this->resolveFileExtension($file),
        );

        $contents = file_get_contents($file->getRealPath());
        if ($contents === false) {
            throw new RuntimeException('Failed to read upload file.');
        }

        $this->putObject($config, $cosKey, $contents, $file->getMimeType() ?: $file->getClientMimeType() ?: 'application/octet-stream');

        $upload = Upload::query()->create([
            'user_id' => $userId,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?: $file->getClientMimeType(),
            'size_bytes' => $file->getSize() ?: 0,
            'cos_key' => $cosKey,
            'url' => $this->buildPublicUrl($config, $cosKey),
            'status' => 'stored',
        ]);

        return [
            'upload' => $upload->toArray(),
        ];
    }

    public function storeGeneratedImage(int $taskId, string $binaryOrUrl): array
    {
        $task = GenerationTask::query()->findOrFail($taskId);

        return [
            'generated_image' => $this->storeGeneratedImageForTask($task, $binaryOrUrl)->toArray(),
        ];
    }

    public function storeGeneratedImagesFromProviderResult(GenerationTask $task, array $providerResult): array
    {
        $storedImages = [];

        foreach ($this->extractGeneratedImagePayloads($providerResult) as $payload) {
            $storedImages[] = $this->storeGeneratedImageForTask($task, $payload)->toArray();
        }

        return $storedImages;
    }

    private function storeGeneratedImageForTask(GenerationTask $task, string $binaryOrUrl): GeneratedImage
    {
        $config = $this->resolveRuntimeConfig();
        [$contents, $mimeType, $source] = $this->resolveGeneratedImagePayload($binaryOrUrl);
        $cosKey = $this->buildObjectKey('generated', 'task-' . $task->id, $this->extensionFromMimeType($mimeType) ?? 'png');
        $this->putObject($config, $cosKey, $contents, $mimeType);

        return $task->generatedImages()->create([
            'user_id' => $task->user_id,
            'cos_key' => $cosKey,
            'url' => $this->buildPublicUrl($config, $cosKey),
            'metadata' => [
                'mime_type' => $mimeType,
                'source' => $source,
            ],
        ]);
    }

    /**
     * @return array{
     *     secret_id: string,
     *     secret_key: string,
     *     bucket: string,
     *     region: string,
     *     cdn_domain: ?string,
     *     upload_dir: string
     * }
     */
    private function resolveRuntimeConfig(): array
    {
        $latest = CosConfig::query()->latest('id')->first();

        if ($latest !== null) {
            if (! $latest->is_enabled) {
                throw new RuntimeException('COS storage is disabled.');
            }

            if (empty($latest->secret_key_encrypted)) {
                throw new RuntimeException('COS secret key is not configured.');
            }

            return [
                'secret_id' => (string) $latest->secret_id,
                'secret_key' => Crypt::decryptString((string) $latest->secret_key_encrypted),
                'bucket' => (string) $latest->bucket,
                'region' => (string) $latest->region,
                'cdn_domain' => $latest->cdn_domain ? (string) $latest->cdn_domain : null,
                'upload_dir' => $latest->upload_dir ? (string) $latest->upload_dir : 'uploads',
            ];
        }

        $localConfig = $this->resolveLocalTestingRuntimeConfig();
        if ($localConfig !== null) {
            return $localConfig;
        }

        $diskConfig = config('filesystems.disks.cos', []);
        if (
            is_array($diskConfig) &&
            $this->hasFilledValues($diskConfig, ['key', 'secret', 'bucket', 'region'])
        ) {
            return [
                'secret_id' => (string) $diskConfig['key'],
                'secret_key' => (string) $diskConfig['secret'],
                'bucket' => (string) $diskConfig['bucket'],
                'region' => (string) $diskConfig['region'],
                'cdn_domain' => ! empty($diskConfig['url']) ? (string) $diskConfig['url'] : null,
                'upload_dir' => 'uploads',
            ];
        }

        throw new RuntimeException('COS storage is not configured.');
    }

    private function putObject(array $config, string $cosKey, string $contents, string $mimeType): void
    {
        $localDisk = $this->resolveLocalTestingDisk();
        if ($localDisk !== null) {
            $stored = Storage::build($localDisk)->put($cosKey, $contents);
            if ($stored === false) {
                throw new RuntimeException('Failed to store file on local COS test disk.');
            }

            return;
        }

        $host = sprintf('%s.cos.%s.myqcloud.com', $config['bucket'], $config['region']);
        $path = '/' . $this->encodeObjectPath($cosKey);
        $date = gmdate('D, d M Y H:i:s \G\M\T');
        $headers = [
            'content-length' => (string) strlen($contents),
            'content-md5' => base64_encode(md5($contents, true)),
            'content-type' => $mimeType,
            'date' => $date,
            'host' => $host,
        ];
        $authorization = $this->buildCosAuthorization('put', $path, $headers, $config);

        try {
            Http::withHeaders([
                'Authorization' => $authorization,
                'Content-Length' => $headers['content-length'],
                'Content-MD5' => $headers['content-md5'],
                'Content-Type' => $headers['content-type'],
                'Date' => $headers['date'],
                'Host' => $headers['host'],
            ])->send('PUT', 'https://' . $host . $path, [
                'body' => $contents,
            ])->throw();
        } catch (RequestException $exception) {
            throw new RuntimeException('Failed to upload file to COS: ' . $exception->getMessage(), 0, $exception);
        }
    }

    private function buildCosAuthorization(string $method, string $path, array $headers, array $config): string
    {
        ksort($headers);
        $headerList = implode(';', array_keys($headers));
        $httpHeaders = $this->buildCanonicalPairs($headers);
        $signStart = time();
        $signEnd = $signStart + 7200;
        $keyTime = $signStart . ';' . $signEnd;
        $signKey = hash_hmac('sha1', $keyTime, (string) $config['secret_key']);
        $httpString = strtolower($method) . "\n" . $path . "\n\n" . $httpHeaders . "\n";
        $stringToSign = "sha1\n" . $keyTime . "\n" . sha1($httpString) . "\n";
        $signature = hash_hmac('sha1', $stringToSign, $signKey);

        return 'q-sign-algorithm=sha1'
            . '&q-ak=' . $config['secret_id']
            . '&q-sign-time=' . $keyTime
            . '&q-key-time=' . $keyTime
            . '&q-header-list=' . $headerList
            . '&q-url-param-list='
            . '&q-signature=' . $signature;
    }

    private function buildCanonicalPairs(array $items): string
    {
        $pairs = [];
        foreach ($items as $key => $value) {
            $pairs[] = rawurlencode(strtolower((string) $key)) . '=' . rawurlencode((string) $value);
        }

        return implode('&', $pairs);
    }

    private function resolveLocalTestingDisk(): ?array
    {
        $existing = config('filesystems.disks.cos', []);
        if (! is_array($existing) || ($existing['driver'] ?? null) !== 'local') {
            return null;
        }

        return [
            'driver' => 'local',
            'root' => $existing['root'] ?? storage_path('app/cos'),
            'throw' => true,
        ];
    }

    private function hasFilledValues(array $config, array $keys): bool
    {
        foreach ($keys as $key) {
            if (empty($config[$key])) {
                return false;
            }
        }

        return true;
    }

    private function encodeObjectPath(string $cosKey): string
    {
        return implode('/', array_map('rawurlencode', explode('/', ltrim($cosKey, '/'))));
    }

    private function buildPublicUrl(array $config, string $cosKey): string
    {
        $baseUrl = $config['cdn_domain'] ?: sprintf(
            'https://%s.cos.%s.myqcloud.com',
            $config['bucket'],
            $config['region'],
        );

        return rtrim((string) $baseUrl, '/') . '/' . $this->encodeObjectPath($cosKey);
    }

    private function buildObjectKey(string $baseDir, string $prefix, string $extension): string
    {
        return implode('/', array_filter([
            trim($baseDir, '/'),
            now()->format('Y/m/d'),
            $prefix . '-' . Str::ulid() . '.' . strtolower($extension),
        ]));
    }

    private function resolveFileExtension(UploadedFile $file): string
    {
        $extension = $file->guessExtension() ?: $file->clientExtension();
        if ($extension !== null && $extension !== '') {
            return strtolower($extension);
        }

        return $this->extensionFromMimeType($file->getMimeType() ?: $file->getClientMimeType()) ?? 'bin';
    }

    private function extensionFromMimeType(?string $mimeType): ?string
    {
        $normalized = $this->normalizeMimeType($mimeType);

        return match ($normalized) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/heic' => 'heic',
            'image/heif' => 'heif',
            'image/gif' => 'gif',
            default => null,
        };
    }

    /**
     * @return array<int, string>
     */
    private function extractGeneratedImagePayloads(array $providerResult): array
    {
        $candidates = [];
        foreach (['images', 'data'] as $key) {
            if (isset($providerResult[$key]) && is_array($providerResult[$key])) {
                $this->appendGeneratedImageCandidates($providerResult[$key], $candidates);
            }
        }

        if (isset($providerResult['raw']) && is_array($providerResult['raw'])) {
            foreach (['images', 'data'] as $key) {
                if (isset($providerResult['raw'][$key]) && is_array($providerResult['raw'][$key])) {
                    $this->appendGeneratedImageCandidates($providerResult['raw'][$key], $candidates);
                }
            }
        }

        $payloads = [];
        foreach ($candidates as $candidate) {
            $payload = $this->normalizeGeneratedImageCandidate($candidate);
            if ($payload !== null) {
                $payloads[sha1($payload)] = $payload;
            }
        }

        return array_values($payloads);
    }

    private function appendGeneratedImageCandidates(array $source, array &$candidates): void
    {
        if ($this->looksLikeSingleImageCandidate($source)) {
            $candidates[] = $source;

            return;
        }

        foreach ($source as $candidate) {
            $candidates[] = $candidate;
        }
    }

    private function looksLikeSingleImageCandidate(array $source): bool
    {
        foreach (['url', 'image_url', 'b64_json', 'b64', 'base64'] as $key) {
            if (isset($source[$key])) {
                return true;
            }
        }

        return false;
    }

    private function normalizeGeneratedImageCandidate(mixed $candidate): ?string
    {
        if (is_string($candidate) && $candidate !== '') {
            return $candidate;
        }

        if (! is_array($candidate)) {
            return null;
        }

        foreach (['url', 'image_url'] as $key) {
            if (isset($candidate[$key]) && is_string($candidate[$key]) && $candidate[$key] !== '') {
                return $candidate[$key];
            }
        }

        foreach (['b64_json', 'b64', 'base64'] as $key) {
            if (isset($candidate[$key]) && is_string($candidate[$key]) && $candidate[$key] !== '') {
                $mimeType = is_string($candidate['mime_type'] ?? null) ? $candidate['mime_type'] : 'image/png';

                return 'data:' . $mimeType . ';base64,' . $candidate[$key];
            }
        }

        return null;
    }

    /**
     * @return ?array{
     *     secret_id: string,
     *     secret_key: string,
     *     bucket: string,
     *     region: string,
     *     cdn_domain: ?string,
     *     upload_dir: string
     * }
     */
    private function resolveLocalTestingRuntimeConfig(): ?array
    {
        $diskConfig = config('filesystems.disks.cos', []);
        if (! is_array($diskConfig) || ($diskConfig['driver'] ?? null) !== 'local') {
            return null;
        }

        return [
            'secret_id' => 'local-testing-secret-id',
            'secret_key' => 'local-testing-secret-key',
            'bucket' => 'local-testing-bucket',
            'region' => 'local-testing-region',
            'cdn_domain' => ! empty($diskConfig['url']) ? (string) $diskConfig['url'] : 'https://local-cos.test',
            'upload_dir' => ! empty($diskConfig['upload_dir']) ? (string) $diskConfig['upload_dir'] : 'uploads',
        ];
    }

    /**
     * @return array{0: string, 1: string, 2: string}
     */
    private function resolveGeneratedImagePayload(string $binaryOrUrl): array
    {
        if (preg_match('/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i', $binaryOrUrl, $matches) === 1) {
            $mimeType = strtolower($matches[1]);
            $this->assertAllowedGeneratedImageMimeType($mimeType);

            $decoded = base64_decode($matches[2], true);
            if ($decoded === false) {
                throw new RuntimeException('Invalid base64 image payload.');
            }

            $this->assertGeneratedImageByteLength(strlen($decoded));

            return [$decoded, strtolower($matches[1]), 'base64'];
        }

        if (filter_var($binaryOrUrl, FILTER_VALIDATE_URL)) {
            return $this->downloadRemoteGeneratedImage($binaryOrUrl);
        }

        $this->assertGeneratedImageByteLength(strlen($binaryOrUrl));

        return [$binaryOrUrl, 'image/png', 'binary'];
    }

    /**
     * @return array{0: string, 1: string, 2: string}
     */
    private function downloadRemoteGeneratedImage(string $url): array
    {
        $this->assertSafeRemoteImageUrl($url);

        $temporaryPath = tempnam(sys_get_temp_dir(), 'generated-image-');
        if ($temporaryPath === false) {
            throw new RuntimeException('Failed to create temporary image file.');
        }

        $maxBytes = self::MAX_GENERATED_IMAGE_BYTES;

        try {
            $response = Http::connectTimeout(5)
                ->timeout(30)
                ->withOptions([
                    'allow_redirects' => false,
                    'sink' => $temporaryPath,
                    'progress' => static function ($downloadTotal, $downloadedBytes) use ($maxBytes): void {
                        if ((int) $downloadTotal > $maxBytes || (int) $downloadedBytes > $maxBytes) {
                            throw new RuntimeException('Generated image exceeds maximum allowed size.');
                        }
                    },
                ])
                ->get($url);

            if ($response->status() >= 300 && $response->status() < 400) {
                throw new RuntimeException('Remote generated image redirects are not allowed.');
            }

            $response->throw();

            $mimeType = $this->normalizeMimeType($response->header('Content-Type'));
            $this->assertAllowedGeneratedImageMimeType($mimeType);
            $this->assertGeneratedImageContentLength($response->header('Content-Length'));

            $fileSize = filesize($temporaryPath);
            if ($fileSize === false || $fileSize <= 0) {
                throw new RuntimeException('Remote generated image is empty.');
            }

            $this->assertGeneratedImageByteLength((int) $fileSize);

            $contents = file_get_contents($temporaryPath);
            if ($contents === false) {
                throw new RuntimeException('Failed to read downloaded generated image.');
            }

            return [$contents, $mimeType, 'remote_url'];
        } finally {
            if (is_file($temporaryPath)) {
                @unlink($temporaryPath);
            }
        }
    }

    private function assertSafeRemoteImageUrl(string $url): void
    {
        $parts = parse_url($url);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = trim((string) ($parts['host'] ?? ''), '[]');

        if ($scheme !== 'https' || $host === '') {
            throw new RuntimeException('Only HTTPS remote generated image URLs are allowed.');
        }

        $lowerHost = strtolower($host);
        if ($lowerHost === 'localhost' || str_ends_with($lowerHost, '.localhost')) {
            throw new RuntimeException('Localhost remote generated image URLs are not allowed.');
        }

        $addresses = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : gethostbynamel($host);
        if (! is_array($addresses) || $addresses === []) {
            throw new RuntimeException('Remote generated image host could not be resolved.');
        }

        foreach ($addresses as $address) {
            if (! $this->isPublicIpAddress($address)) {
                throw new RuntimeException('Remote generated image URL resolves to a restricted address.');
            }
        }
    }

    private function isPublicIpAddress(string $address): bool
    {
        return filter_var(
            $address,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE,
        ) !== false;
    }

    private function assertAllowedGeneratedImageMimeType(string $mimeType): void
    {
        if (! in_array($mimeType, self::ALLOWED_GENERATED_IMAGE_MIME_TYPES, true)) {
            throw new RuntimeException('Remote generated image content type is not allowed.');
        }
    }

    private function assertGeneratedImageContentLength(?string $contentLength): void
    {
        $normalized = trim((string) $contentLength);
        if ($normalized === '' || ! ctype_digit($normalized)) {
            return;
        }

        $this->assertGeneratedImageByteLength((int) $normalized);
    }

    private function assertGeneratedImageByteLength(int $bytes): void
    {
        if ($bytes > self::MAX_GENERATED_IMAGE_BYTES) {
            throw new RuntimeException('Generated image exceeds maximum allowed size.');
        }
    }

    private function normalizeMimeType(?string $mimeType): string
    {
        return strtolower(trim((string) explode(';', (string) $mimeType)[0]));
    }
}

