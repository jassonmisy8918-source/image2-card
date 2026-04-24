<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Symfony\Component\Process\Process;

class TestCommand extends Command
{
    protected $signature = 'test';

    protected $description = 'Run the PHPUnit test suite for this backend skeleton.';

    public function handle(): int
    {
        $phpunit = base_path('vendor/bin/phpunit');

        if (! is_file($phpunit)) {
            $this->error('Unable to locate vendor/bin/phpunit. Run composer install first.');

            return self::FAILURE;
        }

        $process = new Process([PHP_BINARY, $phpunit], base_path());
        $process->setTimeout(null);
        $process->run(static function (string $type, string $buffer): void {
            echo $buffer;
        });

        return $process->getExitCode() ?? self::FAILURE;
    }
}
