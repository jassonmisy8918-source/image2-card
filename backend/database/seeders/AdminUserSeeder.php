<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\AdminUser;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('ADMIN_DEFAULT_EMAIL');
        $password = env('ADMIN_DEFAULT_PASSWORD');

        if (! is_string($email) || $email === '' || ! is_string($password) || $password === '') {
            return;
        }

        AdminUser::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => (string) env('ADMIN_DEFAULT_NAME', 'Admin'),
                'password' => $password,
                'roles' => ['super_admin'],
                'status' => 'active',
            ],
        );
    }
}
