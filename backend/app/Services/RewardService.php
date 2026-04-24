<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;

class RewardService
{
    public function __construct(private readonly DiamondService $diamonds)
    {
    }

    public function grant(User $user, string $type, int $diamonds, array $context = []): array
    {
        $this->diamonds->credit($user, $diamonds, 'reward:' . $type, $context['source_id'] ?? null);

        return [
            'type' => $type,
            'diamonds' => $diamonds,
            'context' => $context,
        ];
    }
}

