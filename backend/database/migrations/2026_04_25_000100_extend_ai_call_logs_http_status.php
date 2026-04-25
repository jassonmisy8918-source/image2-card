<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_call_logs', static function (Blueprint $table): void {
            if (! Schema::hasColumn('ai_call_logs', 'http_status')) {
                $table->unsignedSmallInteger('http_status')->nullable()->after('latency_ms');
            }
        });
    }

    public function down(): void
    {
        Schema::table('ai_call_logs', static function (Blueprint $table): void {
            if (Schema::hasColumn('ai_call_logs', 'http_status')) {
                $table->dropColumn('http_status');
            }
        });
    }
};
