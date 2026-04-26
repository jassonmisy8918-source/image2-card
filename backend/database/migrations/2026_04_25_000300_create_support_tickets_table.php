<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('support_tickets', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index();
            $table->foreignId('handled_by_admin_user_id')->nullable()->index();
            $table->string('category', 32)->default('other')->index();
            $table->string('status', 32)->default('open')->index();
            $table->string('priority', 32)->default('normal')->index();
            $table->string('subject', 120);
            $table->text('content');
            $table->string('contact', 120)->nullable();
            $table->string('related_type', 64)->nullable()->index();
            $table->unsignedBigInteger('related_id')->nullable()->index();
            $table->json('client_context')->nullable();
            $table->text('admin_reply')->nullable();
            $table->text('admin_note')->nullable();
            $table->timestamp('handled_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'created_at']);
            $table->index(['user_id', 'status']);
            $table->index(['related_type', 'related_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('support_tickets');
    }
};
