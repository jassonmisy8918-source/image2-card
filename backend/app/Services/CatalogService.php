<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Category;
use App\Models\ImageType;

class CatalogService
{
    public function categoryTree(): array
    {
        return Category::query()
            ->whereNull('parent_id')
            ->with(['children' => static fn ($query) => $query->where('is_enabled', true)->orderBy('sort_order')])
            ->where('is_enabled', true)
            ->orderBy('sort_order')
            ->get()
            ->toArray();
    }

    public function imageTypes(array $filters = []): array
    {
        return ImageType::query()
            ->when($filters['category_id'] ?? null, static fn ($query, $categoryId) => $query->where('category_id', $categoryId))
            ->when($filters['keyword'] ?? null, static function ($query, $keyword): void {
                $keyword = trim((string) $keyword);
                if ($keyword !== '') {
                    $query->where(static function ($inner) use ($keyword): void {
                        $inner->where('name', 'like', '%' . $keyword . '%')
                            ->orWhere('description', 'like', '%' . $keyword . '%');
                    });
                }
            })
            ->where('is_enabled', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate($this->perPage($filters, 20, 100))
            ->toArray();
    }

    public function imageType(ImageType $imageType): array
    {
        return $imageType->load('category')->toArray();
    }

    private function perPage(array $filters, int $default, int $max): int
    {
        $raw = $filters['per_page'] ?? $filters['page_size'] ?? $filters['pageSize'] ?? $default;
        $perPage = is_numeric($raw) ? (int) $raw : $default;

        return max(1, min($perPage, $max));
    }
}

