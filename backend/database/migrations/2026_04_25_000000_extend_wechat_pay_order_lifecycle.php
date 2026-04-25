<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_orders', static function (Blueprint $table): void {
            if (! Schema::hasColumn('payment_orders', 'refund_no')) {
                $table->string('refund_no')->nullable()->after('refund_reason')->index();
            }

            if (! Schema::hasColumn('payment_orders', 'wechat_refund_id')) {
                $table->string('wechat_refund_id')->nullable()->after('refund_no')->index();
            }

            if (! Schema::hasColumn('payment_orders', 'refund_status')) {
                $table->string('refund_status', 32)->nullable()->after('wechat_refund_id')->index();
            }

            if (! Schema::hasColumn('payment_orders', 'refund_requested_at')) {
                $table->timestamp('refund_requested_at')->nullable()->after('refund_status');
            }

            if (! Schema::hasColumn('payment_orders', 'query_payload')) {
                $table->json('query_payload')->nullable()->after('notify_payload');
            }

            if (! Schema::hasColumn('payment_orders', 'close_payload')) {
                $table->json('close_payload')->nullable()->after('query_payload');
            }
        });
    }

    public function down(): void
    {
        Schema::table('payment_orders', static function (Blueprint $table): void {
            foreach ([
                'close_payload',
                'query_payload',
                'refund_requested_at',
                'refund_status',
                'wechat_refund_id',
                'refund_no',
            ] as $column) {
                if (Schema::hasColumn('payment_orders', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
