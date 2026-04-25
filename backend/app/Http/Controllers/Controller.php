<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller as BaseController;
use Symfony\Component\HttpFoundation\StreamedResponse;

class Controller extends BaseController
{
    use AuthorizesRequests;
    use ValidatesRequests;

    protected function success(array $data = [], string $message = 'ok'): array
    {
        return [
            'code' => 0,
            'message' => $message,
            'data' => $data,
        ];
    }

    protected function accepted(array $data = [], string $message = 'accepted'): array
    {
        return [
            'code' => 0,
            'message' => $message,
            'data' => $data,
        ];
    }

    protected function perPage(Request $request, int $default = 50, int $max = 200): int
    {
        $raw = $request->query('per_page');
        if ($raw === null) {
            $raw = $request->query('page_size');
        }
        if ($raw === null) {
            $raw = $request->query('pageSize', $default);
        }

        $perPage = is_numeric($raw) ? (int) $raw : $default;

        return max(1, min($perPage, $max));
    }

    /**
     * @param array<int, string> $headers
     * @param iterable<int, array<int|string, mixed>> $rows
     */
    protected function csvDownload(string $filename, array $headers, iterable $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($headers, $rows): void {
            $output = fopen('php://output', 'w');
            if ($output === false) {
                return;
            }

            fwrite($output, "\xEF\xBB\xBF");
            fputcsv($output, $headers);

            foreach ($rows as $row) {
                fputcsv($output, array_map([$this, 'csvCell'], array_values($row)));
            }

            fclose($output);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    protected function csvCell(mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        if ($value instanceof \DateTimeInterface) {
            return $value->format(DATE_ATOM);
        }

        if (is_bool($value)) {
            return $value ? '1' : '0';
        }

        if (is_array($value) || is_object($value)) {
            $encoded = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

            return is_string($encoded) ? $encoded : '';
        }

        return (string) $value;
    }
}
