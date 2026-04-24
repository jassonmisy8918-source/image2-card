<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;

class InviteService
{
    public function info(User $user): array
    {
        return [
            'invite_code' => $user->invite_code,
            'invite_count' => 0,
            'rewarded_count' => 0,
        ];
    }
}

