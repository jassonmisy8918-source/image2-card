<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class User extends BaseModel
{
    use SoftDeletes;

    protected $hidden = ['openid', 'unionid'];

    protected $casts = [
        'diamond_balance' => 'integer',
        'last_login_at' => 'datetime',
    ];

    public function generationTasks(): HasMany
    {
        return $this->hasMany(GenerationTask::class);
    }

    public function diamondLedgers(): HasMany
    {
        return $this->hasMany(DiamondLedger::class);
    }

    public function supportTickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class);
    }

    public function accessTokens(): HasMany
    {
        return $this->hasMany(UserAccessToken::class);
    }
}
