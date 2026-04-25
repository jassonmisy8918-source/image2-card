<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\CosConfig;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MiniappUploadControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_upload_persists_record_and_stores_file(): void
    {
        [$token, $user] = $this->loginAndGetUser('upload-success-code');
        $diskRoot = storage_path('framework/testing/disks/cos');
        $this->app['files']->deleteDirectory($diskRoot);
        $this->app['files']->ensureDirectoryExists($diskRoot);

        config([
            'filesystems.disks.cos' => [
                'driver' => 'local',
                'root' => $diskRoot,
            ],
        ]);

        CosConfig::query()->create([
            'secret_id' => 'AKIDEXAMPLE',
            'secret_key_encrypted' => Crypt::encryptString('cos-secret'),
            'bucket' => 'images-1250000000',
            'region' => 'ap-guangzhou',
            'cdn_domain' => 'https://cdn.example.com',
            'upload_dir' => 'uploads',
            'is_enabled' => true,
        ]);

        $response = $this->withHeaders(['Accept' => 'application/json'])
            ->withToken($token)
            ->post('/api/uploads', [
                'file' => $this->pngUpload('portrait.png'),
            ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.upload.user_id', $user->id)
            ->assertJsonPath('data.upload.original_name', 'portrait.png')
            ->assertJsonPath('data.upload.status', 'stored');

        $upload = Upload::query()->firstOrFail();
        $this->assertSame($user->id, $upload->user_id);
        $this->assertStringStartsWith('uploads/', (string) $upload->cos_key);
        $this->assertStringStartsWith('https://cdn.example.com/uploads/', $upload->url);
        $this->assertFileExists($diskRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, (string) $upload->cos_key));
    }

    public function test_local_cos_disk_does_not_require_database_cos_config(): void
    {
        [$token, $user] = $this->loginAndGetUser('upload-local-disk-code');
        $diskRoot = storage_path('framework/testing/disks/local-cos');
        $this->app['files']->deleteDirectory($diskRoot);
        $this->app['files']->ensureDirectoryExists($diskRoot);

        config([
            'filesystems.disks.cos' => [
                'driver' => 'local',
                'root' => $diskRoot,
                'url' => 'https://local-cos.example.test',
                'upload_dir' => 'local-uploads',
            ],
        ]);

        $response = $this->withHeaders(['Accept' => 'application/json'])
            ->withToken($token)
            ->post('/api/uploads', [
                'file' => $this->pngUpload('local.png'),
            ]);

        $response
            ->assertOk()
            ->assertJsonPath('data.upload.user_id', $user->id)
            ->assertJsonPath('data.upload.original_name', 'local.png');

        $upload = Upload::query()->firstOrFail();
        $this->assertStringStartsWith('local-uploads/', (string) $upload->cos_key);
        $this->assertStringStartsWith('https://local-cos.example.test/local-uploads/', $upload->url);
        $this->assertFileExists($diskRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, (string) $upload->cos_key));
    }

    public function test_upload_sends_signed_put_request_to_cos(): void
    {
        [$token] = $this->loginAndGetUser('upload-signed-code');
        Http::fake([
            '*' => Http::response('', 200),
        ]);

        config([
            'filesystems.disks.cos' => [
                'driver' => 'cos-http',
            ],
        ]);

        CosConfig::query()->create([
            'secret_id' => 'AKIDEXAMPLE',
            'secret_key_encrypted' => Crypt::encryptString('cos-secret'),
            'bucket' => 'images-1250000000',
            'region' => 'ap-guangzhou',
            'cdn_domain' => 'https://cdn.example.com',
            'upload_dir' => 'uploads',
            'is_enabled' => true,
        ]);

        $this->withHeaders(['Accept' => 'application/json'])
            ->withToken($token)
            ->post('/api/uploads', [
                'file' => $this->pngUpload('signed.png'),
            ])->assertOk();

        Http::assertSent(function ($request): bool {
            $authorization = $request->header('Authorization')[0] ?? '';
            $body = $request->body();
            parse_str($authorization, $authParts);
            $path = parse_url($request->url(), PHP_URL_PATH) ?: '/';
            $headers = [
                'content-length' => (string) strlen($body),
                'content-md5' => $request->header('Content-MD5')[0] ?? '',
                'content-type' => $request->header('Content-Type')[0] ?? '',
                'date' => $request->header('Date')[0] ?? '',
                'host' => parse_url($request->url(), PHP_URL_HOST) ?: '',
            ];
            ksort($headers);
            $canonicalHeaders = implode('&', array_map(
                static fn (string $key, string $value): string => rawurlencode($key) . '=' . rawurlencode($value),
                array_keys($headers),
                $headers,
            ));
            $keyTime = (string) ($authParts['q-key-time'] ?? '');
            $signKey = hash_hmac('sha1', $keyTime, 'cos-secret');
            $httpString = "put\n" . $path . "\n\n" . $canonicalHeaders . "\n";
            $stringToSign = "sha1\n" . $keyTime . "\n" . sha1($httpString) . "\n";
            $expectedSignature = hash_hmac('sha1', $stringToSign, $signKey);

            return $request->method() === 'PUT'
                && str_starts_with($request->url(), 'https://images-1250000000.cos.ap-guangzhou.myqcloud.com/uploads/')
                && str_starts_with($authorization, 'q-sign-algorithm=sha1&q-ak=AKIDEXAMPLE')
                && str_contains($authorization, 'q-header-list=content-length;content-md5;content-type;date;host')
                && ($request->header('Content-Type')[0] ?? '') === 'image/png'
                && ($request->header('Content-MD5')[0] ?? '') === base64_encode(md5($body, true))
                && ($authParts['q-signature'] ?? '') === $expectedSignature;
        });
    }

    public function test_upload_rejects_non_image_files(): void
    {
        [$token] = $this->loginAndGetUser('upload-invalid-code');

        $response = $this->withHeaders(['Accept' => 'application/json'])
            ->withToken($token)
            ->post('/api/uploads', [
                'file' => UploadedFile::fake()->create('notes.txt', 4, 'text/plain'),
            ]);

        $response->assertStatus(422);
        $this->assertDatabaseCount('uploads', 0);
    }

    private function loginAndGetUser(string $code): array
    {
        $response = $this->postJson('/api/wechat/login', [
            'code' => $code,
        ])->assertOk();

        $user = User::query()->where('id', $response->json('data.user.id'))->firstOrFail();

        return [(string) $response->json('data.sessionToken'), $user];
    }

    private function pngUpload(string $name): UploadedFile
    {
        $directory = storage_path('framework/testing/uploads');
        $this->app['files']->ensureDirectoryExists($directory);

        $path = tempnam($directory, 'upload-');
        $pngPath = $path . '.png';
        rename($path, $pngPath);

        file_put_contents($pngPath, base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l5jK4wAAAABJRU5ErkJggg==',
            true
        ));

        return new UploadedFile($pngPath, $name, 'image/png', null, true);
    }
}
