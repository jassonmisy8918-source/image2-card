<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Jobs\ProcessGenerationTask;
use App\Models\CosConfig;
use App\Models\GenerationTask;
use App\Models\ImageType;
use App\Models\User;
use App\Services\AiProviderService;
use App\Services\CosStorageService;
use App\Services\GenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ProcessGenerationTaskCosTest extends TestCase
{
    use RefreshDatabase;

    public function test_process_generation_task_stores_provider_images_to_cos(): void
    {
        $diskRoot = storage_path('framework/testing/disks/generated-cos');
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

        $user = $this->createUser();
        $imageType = $this->createImageType();
        $task = $this->createGenerationTask($user, $imageType);
        $payload = base64_encode('fake-generated-image');

        $this->app->instance(AiProviderService::class, new class ($payload) extends AiProviderService {
            public function __construct(private readonly string $payload)
            {
            }

            public function generate(GenerationTask $task): array
            {
                return [
                    'provider_id' => 1,
                    'model' => 'fake-image-model',
                    'images' => [
                        [
                            'b64_json' => $this->payload,
                            'mime_type' => 'image/png',
                        ],
                    ],
                    'raw' => [],
                ];
            }
        });

        $this->runJob($task);

        $task->refresh();
        $image = $task->generatedImages()->firstOrFail();

        $this->assertSame('succeeded', $task->status);
        $this->assertSame($user->id, $image->user_id);
        $this->assertStringStartsWith('generated/', (string) $image->cos_key);
        $this->assertStringStartsWith('https://cdn.example.com/generated/', $image->url);
        $this->assertSame('image/png', $image->metadata['mime_type'] ?? null);
        $this->assertSame('base64', $image->metadata['source'] ?? null);
        $this->assertFileExists($diskRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, (string) $image->cos_key));
        $this->assertSame($image->url, $task->response_payload['stored_images'][0]['url'] ?? null);
    }

    public function test_process_generation_task_allows_empty_placeholder_images_without_cos_config(): void
    {
        $user = $this->createUser('empty-output-openid', 'EMPTY001');
        $imageType = $this->createImageType();
        $task = $this->createGenerationTask($user, $imageType);

        $this->app->instance(AiProviderService::class, new class extends AiProviderService {
            public function generate(GenerationTask $task): array
            {
                return [
                    'provider_id' => 1,
                    'model' => 'placeholder',
                    'images' => [],
                    'raw' => [],
                ];
            }
        });

        $this->runJob($task);

        $task->refresh();
        $this->assertSame('succeeded', $task->status);
        $this->assertSame([], $task->response_payload['stored_images'] ?? null);
        $this->assertDatabaseCount('generated_images', 0);
    }

    public function test_process_generation_task_accepts_single_provider_image_object(): void
    {
        $diskRoot = storage_path('framework/testing/disks/generated-single-cos');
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

        $user = $this->createUser('single-output-openid', 'SINGLE001');
        $imageType = $this->createImageType();
        $task = $this->createGenerationTask($user, $imageType);

        $this->app->instance(AiProviderService::class, new class extends AiProviderService {
            public function generate(GenerationTask $task): array
            {
                return [
                    'provider_id' => 1,
                    'model' => 'single-image-model',
                    'images' => [
                        'base64' => base64_encode('single-provider-image'),
                        'mime_type' => 'image/png',
                    ],
                    'raw' => [],
                ];
            }
        });

        $this->runJob($task);

        $task->refresh();
        $image = $task->generatedImages()->firstOrFail();
        $this->assertSame('succeeded', $task->status);
        $this->assertSame($image->url, $task->response_payload['stored_images'][0]['url'] ?? null);
        $this->assertFileExists($diskRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, (string) $image->cos_key));
    }

    public function test_process_generation_task_rejects_unsafe_remote_image_url(): void
    {
        $this->configureLocalCosDisk('unsafe-url-cos');

        $user = $this->createUser('unsafe-output-openid', 'UNSAFE001');
        $imageType = $this->createImageType();
        $task = $this->createGenerationTask($user, $imageType);

        $this->app->instance(AiProviderService::class, new class extends AiProviderService {
            public function generate(GenerationTask $task): array
            {
                return [
                    'provider_id' => 1,
                    'model' => 'unsafe-url-model',
                    'images' => ['http://127.0.0.1/internal.png'],
                    'raw' => [],
                ];
            }
        });

        $this->runJob($task);

        $task->refresh();
        $this->assertSame('failed', $task->status);
        $this->assertStringContainsString('Only HTTPS remote generated image URLs are allowed', (string) $task->failure_reason);
        $this->assertDatabaseCount('generated_images', 0);
    }

    public function test_process_generation_task_rejects_non_image_remote_response(): void
    {
        $this->configureLocalCosDisk('non-image-cos');
        Http::fake([
            'https://8.8.8.8/*' => Http::response('not an image', 200, [
                'Content-Type' => 'text/plain',
                'Content-Length' => '12',
            ]),
        ]);

        $user = $this->createUser('non-image-output-openid', 'NONIMG001');
        $imageType = $this->createImageType();
        $task = $this->createGenerationTask($user, $imageType);

        $this->app->instance(AiProviderService::class, new class extends AiProviderService {
            public function generate(GenerationTask $task): array
            {
                return [
                    'provider_id' => 1,
                    'model' => 'non-image-model',
                    'images' => ['https://8.8.8.8/generated.txt'],
                    'raw' => [],
                ];
            }
        });

        $this->runJob($task);

        $task->refresh();
        $this->assertSame('failed', $task->status);
        $this->assertStringContainsString('content type is not allowed', (string) $task->failure_reason);
        $this->assertDatabaseCount('generated_images', 0);
    }

    private function runJob(GenerationTask $task): void
    {
        (new ProcessGenerationTask((int) $task->id))->handle(
            app(AiProviderService::class),
            app(GenerationService::class),
            app(CosStorageService::class),
        );
    }

    private function configureLocalCosDisk(string $directory): string
    {
        $diskRoot = storage_path('framework/testing/disks/' . $directory);
        $this->app['files']->deleteDirectory($diskRoot);
        $this->app['files']->ensureDirectoryExists($diskRoot);

        config([
            'filesystems.disks.cos' => [
                'driver' => 'local',
                'root' => $diskRoot,
                'url' => 'https://local-cos.example.test',
            ],
        ]);

        return $diskRoot;
    }

    private function createUser(string $openid = 'task-openid', string $inviteCode = 'TASK001'): User
    {
        return User::query()->create([
            'openid' => $openid,
            'invite_code' => $inviteCode,
            'diamond_balance' => 0,
            'status' => 'active',
        ]);
    }

    private function createImageType(): ImageType
    {
        return ImageType::query()->create([
            'category_id' => 1,
            'name' => 'Test Type',
            'price_diamonds' => 0,
            'prompt_template' => 'test prompt',
            'is_enabled' => true,
        ]);
    }

    private function createGenerationTask(User $user, ImageType $imageType): GenerationTask
    {
        return GenerationTask::query()->create([
            'user_id' => $user->id,
            'image_type_id' => $imageType->id,
            'status' => 'queued',
            'diamonds_cost' => 0,
            'prompt_snapshot' => 'test prompt',
        ]);
    }
}
