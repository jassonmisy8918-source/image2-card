<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\GenerationTask;
use App\Models\ImageType;
use App\Models\Upload;
use App\Models\User;
use App\Services\GenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use RuntimeException;
use Tests\TestCase;

class MiniappGenerationSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_generation_detail_is_limited_to_task_owner(): void
    {
        [$ownerToken, $owner] = $this->loginAndGetUser('owner-code');
        [$otherToken] = $this->loginAndGetUser('other-code');
        $imageType = $this->createImageType();
        $task = GenerationTask::query()->create([
            'user_id' => $owner->id,
            'image_type_id' => $imageType->id,
            'status' => 'queued',
            'diamonds_cost' => 0,
            'prompt_snapshot' => 'test prompt',
        ]);

        $this->withToken($ownerToken)->getJson('/api/generations/' . $task->id)
            ->assertOk()
            ->assertJsonPath('data.task.id', $task->id);

        $this->withToken($otherToken)->getJson('/api/generations/' . $task->id)
            ->assertNotFound();
    }

    public function test_generation_creation_rejects_upload_owned_by_another_user(): void
    {
        Queue::fake();

        [, $owner] = $this->loginAndGetUser('upload-owner-code');
        [$otherToken] = $this->loginAndGetUser('upload-other-code');
        $imageType = $this->createImageType();
        $upload = Upload::query()->create([
            'user_id' => $owner->id,
            'url' => 'https://cos.example.com/upload.jpg',
            'status' => 'stored',
        ]);

        $this->withToken($otherToken)->postJson('/api/generations', [
            'image_type_id' => $imageType->id,
            'upload_id' => $upload->id,
        ])->assertNotFound();

        $this->assertDatabaseCount('generation_tasks', 0);
    }

    public function test_generation_creation_multiplies_cost_by_generate_count(): void
    {
        Queue::fake();

        [$token, $user] = $this->loginAndGetUser('count-cost-code');
        $user->forceFill(['diamond_balance' => 100])->save();
        $imageType = $this->createImageType(['price_diamonds' => 5]);

        $this->withToken($token)->postJson('/api/generations', [
            'image_type_id' => $imageType->id,
            'input_params' => [
                'count' => 4,
            ],
        ])->assertAccepted()
            ->assertJsonPath('data.task.cost_diamonds', 20)
            ->assertJsonPath('data.task.generateCount', 4);

        $user->refresh();
        $this->assertSame(80, $user->diamond_balance);
        $this->assertDatabaseHas('diamond_ledgers', [
            'user_id' => $user->id,
            'type' => 'debit',
            'amount' => -20,
            'source_type' => 'generation_task',
        ]);
    }

    public function test_generation_creation_rejects_invalid_generate_count(): void
    {
        Queue::fake();

        [$token] = $this->loginAndGetUser('invalid-count-code');
        $imageType = $this->createImageType();

        $this->withToken($token)->postJson('/api/generations', [
            'image_type_id' => $imageType->id,
            'input_params' => [
                'count' => 3,
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['input_params.count']);

        $this->assertDatabaseCount('generation_tasks', 0);
    }

    public function test_generation_creation_rejects_disabled_image_type(): void
    {
        Queue::fake();

        [$token] = $this->loginAndGetUser('disabled-type-code');
        $imageType = $this->createImageType(['is_enabled' => false]);

        $this->withToken($token)->postJson('/api/generations', [
            'image_type_id' => $imageType->id,
        ])->assertNotFound();

        $this->assertDatabaseCount('generation_tasks', 0);
    }

    public function test_generation_create_rolls_back_when_diamond_debit_fails(): void
    {
        Queue::fake();

        [, $user] = $this->loginAndGetUser('poor-user-code');
        $imageType = $this->createImageType(['price_diamonds' => 10]);

        try {
            app(GenerationService::class)->create($user, $imageType, null, ['image_type_id' => $imageType->id]);
            $this->fail('Expected insufficient diamond balance exception.');
        } catch (RuntimeException $exception) {
            $this->assertSame('Insufficient diamond balance.', $exception->getMessage());
        }

        $this->assertDatabaseCount('generation_tasks', 0);
        $this->assertDatabaseCount('diamond_ledgers', 0);
    }

    private function loginAndGetUser(string $code): array
    {
        $response = $this->postJson('/api/wechat/login', [
            'code' => $code,
        ])->assertOk();

        $user = User::query()->where('id', $response->json('data.user.id'))->firstOrFail();

        return [(string) $response->json('data.sessionToken'), $user];
    }

    private function createImageType(array $overrides = []): ImageType
    {
        return ImageType::query()->create(array_merge([
            'category_id' => 1,
            'name' => 'Test Type',
            'price_diamonds' => 0,
            'prompt_template' => 'test prompt',
            'is_enabled' => true,
        ], $overrides));
    }
}
