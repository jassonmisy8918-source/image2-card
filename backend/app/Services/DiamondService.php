<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use RuntimeException;

class DiamondService
{
    public function balance(User $user): int
    {
        return (int) $user->diamond_balance;
    }

    public function debit(User $user, int $amount, string $sourceType, ?int $sourceId = null, ?string $remark = null): void
    {
        if ($amount <= 0) {
            return;
        }

        if ($user->diamond_balance < $amount) {
            throw new RuntimeException('Insufficient diamond balance.');
        }

        $before = (int) $user->diamond_balance;
        $after = $before - $amount;
        $user->forceFill(['diamond_balance' => $after])->save();
        $user->diamondLedgers()->create([
            'type' => 'debit',
            'amount' => -$amount,
            'balance_before' => $before,
            'balance_after' => $after,
            'source_type' => $sourceType,
            'source_id' => $sourceId,
            'remark' => $remark,
        ]);
    }

    public function credit(User $user, int $amount, string $sourceType, ?int $sourceId = null, ?string $remark = null): void
    {
        if ($amount <= 0) {
            return;
        }

        $before = (int) $user->diamond_balance;
        $after = $before + $amount;
        $user->forceFill(['diamond_balance' => $after])->save();
        $user->diamondLedgers()->create([
            'type' => 'credit',
            'amount' => $amount,
            'balance_before' => $before,
            'balance_after' => $after,
            'source_type' => $sourceType,
            'source_id' => $sourceId,
            'remark' => $remark,
        ]);
    }
}

