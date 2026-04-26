<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('generation_result_actions', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('generation_task_id')->index();
            $table->foreignId('user_id')->index();
            $table->foreignId('generated_image_id')->nullable()->index();
            $table->string('action', 32)->index();
            $table->unsignedSmallInteger('result_index')->nullable();
            $table->string('channel', 64)->nullable();
            $table->string('scene', 64)->nullable();
            $table->string('client_event_id', 128)->nullable()->index();
            $table->json('metadata')->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('user_agent')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('generation_result_actions');
    }
};
