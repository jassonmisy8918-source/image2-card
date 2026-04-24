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
            ->where('is_enabled', true)
            ->orderBy('sort_order')
            ->paginate((int) ($filters['page_size'] ?? 20))
            ->toArray();
    }

    public function imageType(ImageType $imageType): array
    {
        return $imageType->load('category')->toArray();
    }
}

