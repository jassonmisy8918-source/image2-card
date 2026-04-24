<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('users', static function (Blueprint $table): void {
            $table->id();
            $table->string('openid')->unique();
            $table->string('unionid')->nullable()->index();
            $table->string('nickname')->nullable();
            $table->string('avatar_url')->nullable();
            $table->unsignedInteger('diamond_balance')->default(0);
            $table->string('invite_code', 32)->unique();
            $table->foreignId('inviter_id')->nullable()->index();
            $table->string('status', 32)->default('active')->index();
            $table->timestamp('last_login_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('admin_users', static function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->json('roles')->nullable();
            $table->string('status', 32)->default('active')->index();
            $table->timestamp('last_login_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('categories', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('parent_id')->nullable()->index();
            $table->string('name');
            $table->string('slug')->nullable()->index();
            $table->string('cover_url')->nullable();
            $table->unsignedTinyInteger('level')->default(1)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_enabled')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('image_types', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('category_id')->index();
            $table->string('name');
            $table->string('slug')->nullable()->index();
            $table->string('example_image_url')->nullable();
            $table->text('description')->nullable();
            $table->unsignedInteger('price_diamonds')->default(0);
            $table->text('prompt_template');
            $table->json('output_params')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_enabled')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('uploads', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index();
            $table->string('original_name')->nullable();
            $table->string('mime_type', 100)->nullable();
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->string('local_path')->nullable();
            $table->string('cos_key')->nullable()->index();
            $table->string('url');
            $table->string('status', 32)->default('stored')->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('ai_provider_configs', static function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('base_url');
            $table->text('api_key_encrypted')->nullable();
            $table->string('model');
            $table->string('endpoint_path')->default('/v1/images/generations');
            $table->unsignedInteger('timeout_seconds')->default(60);
            $table->unsignedTinyInteger('retry_times')->default(1);
            $table->boolean('is_enabled')->default(false)->index();
            $table->json('extra')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('generation_tasks', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index();
            $table->foreignId('image_type_id')->index();
            $table->foreignId('upload_id')->nullable()->index();
            $table->foreignId('ai_provider_config_id')->nullable()->index();
            $table->string('status', 32)->default('pending')->index();
            $table->unsignedInteger('diamonds_cost')->default(0);
            $table->text('prompt_snapshot');
            $table->json('request_payload')->nullable();
            $table->json('response_payload')->nullable();
            $table->text('failure_reason')->nullable();
            $table->timestamp('queued_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('generated_images', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('generation_task_id')->index();
            $table->foreignId('user_id')->index();
            $table->string('cos_key')->nullable()->index();
            $table->string('url');
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('diamond_ledgers', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index();
            $table->string('type', 64)->index();
            $table->integer('amount');
            $table->unsignedInteger('balance_before');
            $table->unsignedInteger('balance_after');
            $table->string('source_type')->nullable()->index();
            $table->unsignedBigInteger('source_id')->nullable()->index();
            $table->string('remark')->nullable();
            $table->timestamps();
        });

        Schema::create('recharge_packages', static function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->unsignedInteger('diamonds');
            $table->unsignedInteger('bonus_diamonds')->default(0);
            $table->unsignedInteger('price_cents');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_enabled')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('payment_orders', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index();
            $table->foreignId('recharge_package_id')->nullable()->index();
            $table->string('order_no')->unique();
            $table->string('wechat_transaction_id')->nullable()->index();
            $table->unsignedInteger('amount_cents');
            $table->unsignedInteger('diamonds');
            $table->string('status', 32)->default('pending')->index();
            $table->json('prepay_payload')->nullable();
            $table->json('notify_payload')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('reward_rules', static function (Blueprint $table): void {
            $table->id();
            $table->string('type', 64)->unique();
            $table->boolean('is_enabled')->default(false)->index();
            $table->unsignedInteger('diamonds')->default(0);
            $table->json('trigger_conditions')->nullable();
            $table->json('claim_limits')->nullable();
            $table->timestamps();
        });

        Schema::create('reward_records', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index();
            $table->string('type', 64)->index();
            $table->unsignedInteger('diamonds');
            $table->string('status', 32)->default('granted')->index();
            $table->string('source_type')->nullable()->index();
            $table->unsignedBigInteger('source_id')->nullable()->index();
            $table->timestamp('claimed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('invite_relations', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('inviter_id')->index();
            $table->foreignId('invitee_id')->unique();
            $table->string('status', 32)->default('bound')->index();
            $table->timestamp('rewarded_at')->nullable();
            $table->timestamps();
        });

        Schema::create('ad_reward_records', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index();
            $table->string('ad_unit_id');
            $table->string('reward_token')->unique();
            $table->unsignedInteger('diamonds');
            $table->date('reward_date')->index();
            $table->string('status', 32)->default('granted')->index();
            $table->timestamps();
        });

        Schema::create('system_configs', static function (Blueprint $table): void {
            $table->id();
            $table->string('config_group', 64)->index();
            $table->string('key')->index();
            $table->json('value')->nullable();
            $table->string('remark')->nullable();
            $table->timestamps();
            $table->unique(['config_group', 'key']);
        });

        Schema::create('cos_configs', static function (Blueprint $table): void {
            $table->id();
            $table->string('secret_id');
            $table->text('secret_key_encrypted')->nullable();
            $table->string('bucket');
            $table->string('region');
            $table->string('cdn_domain')->nullable();
            $table->string('upload_dir')->default('uploads');
            $table->boolean('is_enabled')->default(false)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('wechat_pay_configs', static function (Blueprint $table): void {
            $table->id();
            $table->string('mch_id');
            $table->string('app_id');
            $table->text('api_v3_key_encrypted')->nullable();
            $table->text('private_key_path')->nullable();
            $table->text('certificate_serial_no')->nullable();
            $table->string('notify_url');
            $table->boolean('is_enabled')->default(false)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('wechat_ad_configs', static function (Blueprint $table): void {
            $table->id();
            $table->string('app_id');
            $table->string('rewarded_video_ad_unit_id');
            $table->unsignedInteger('reward_diamonds')->default(0);
            $table->unsignedInteger('daily_limit')->default(0);
            $table->boolean('is_enabled')->default(false)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('ai_call_logs', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('generation_task_id')->nullable()->index();
            $table->foreignId('ai_provider_config_id')->nullable()->index();
            $table->string('request_id')->nullable()->index();
            $table->string('status', 32)->index();
            $table->unsignedInteger('latency_ms')->nullable();
            $table->json('request_payload')->nullable();
            $table->json('response_payload')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamps();
        });

        Schema::create('admin_operation_logs', static function (Blueprint $table): void {
            $table->id();
            $table->foreignId('admin_user_id')->nullable()->index();
            $table->string('action', 128)->index();
            $table->string('target_type')->nullable()->index();
            $table->unsignedBigInteger('target_id')->nullable()->index();
            $table->json('payload')->nullable();
            $table->string('ip')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach ([
            'admin_operation_logs',
            'ai_call_logs',
            'wechat_ad_configs',
            'wechat_pay_configs',
            'cos_configs',
            'system_configs',
            'ad_reward_records',
            'invite_relations',
            'reward_records',
            'reward_rules',
            'payment_orders',
            'recharge_packages',
            'diamond_ledgers',
            'generated_images',
            'generation_tasks',
            'ai_provider_configs',
            'uploads',
            'image_types',
            'categories',
            'admin_users',
            'users',
        ] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
