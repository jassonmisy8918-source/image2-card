<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Artisan;

Artisan::command('app:about-skeleton', static function (): void {
    $this->comment('images2-pro backend skeleton is ready for real Laravel integration.');
})->purpose('Describe the current backend skeleton state.');
