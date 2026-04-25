<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('recharge_packages', static function (Blueprint $table): void {
            if (! Schema::hasColumn('recharge_packages', 'description')) {
                $table->string('description')->nullable()->after('price_cents');
            }

            if (! Schema::hasColumn('recharge_packages', 'badge_text')) {
                $table->string('badge_text', 32)->nullable()->after('description');
            }
        });

        Schema::table('payment_orders', static function (Blueprint $table): void {
            if (! Schema::hasColumn('payment_orders', 'closed_at')) {
                $table->timestamp('closed_at')->nullable()->after('paid_at');
            }

            if (! Schema::hasColumn('payment_orders', 'refunded_at')) {
                $table->timestamp('refunded_at')->nullable()->after('closed_at');
            }

            if (! Schema::hasColumn('payment_orders', 'refund_reason')) {
                $table->string('refund_reason')->nullable()->after('refunded_at');
            }

            if (! Schema::hasColumn('payment_orders', 'refund_payload')) {
                $table->json('refund_payload')->nullable()->after('refund_reason');
            }
        });
    }

    public function down(): void
    {
        Schema::table('payment_orders', static function (Blueprint $table): void {
            foreach (['refund_payload', 'refund_reason', 'refunded_at', 'closed_at'] as $column) {
                if (Schema::hasColumn('payment_orders', $column)) {
                    $table->dropColumn($column);
                }
            }
        });

        Schema::table('recharge_packages', static function (Blueprint $table): void {
            if (Schema::hasColumn('recharge_packages', 'badge_text')) {
                $table->dropColumn('badge_text');
            }

            if (Schema::hasColumn('recharge_packages', 'description')) {
                $table->dropColumn('description');
            }
        });
    }
};
