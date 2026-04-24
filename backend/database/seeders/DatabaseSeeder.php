<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\RewardRule;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(AdminUserSeeder::class);

        foreach ([
            'registration',
            'invite',
            'ad',
            'first_generation',
            'first_recharge',
        ] as $type) {
            RewardRule::query()->firstOrCreate(
                ['type' => $type],
                [
                    'is_enabled' => false,
                    'diamonds' => 0,
                    'trigger_conditions' => [],
                    'claim_limits' => [],
                ],
            );
        }
    }
}
