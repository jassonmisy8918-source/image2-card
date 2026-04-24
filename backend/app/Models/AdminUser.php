<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class AdminUser extends BaseModel
{
    use SoftDeletes;

    protected $hidden = ['password'];

    protected $casts = [
        'roles' => 'array',
        'last_login_at' => 'datetime',
        'password' => 'hashed',
    ];

    public function accessTokens(): HasMany
    {
        return $this->hasMany(AdminAccessToken::class);
    }
}
