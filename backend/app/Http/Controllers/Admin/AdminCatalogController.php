<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\ImageType;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AdminCatalogController extends Controller
{
    public function categories(): array
    {
        return $this->success(Category::query()->with('children')->orderBy('sort_order')->paginate(50)->toArray());
    }

    public function storeCategory(Request $request): array
    {
        $data = $this->validateCategory($request);

        return $this->success(['category' => Category::query()->create($data)->toArray()]);
    }

    public function updateCategory(Request $request, Category $category): array
    {
        $category->update($this->validateCategory($request, $category));

        return $this->success(['category' => $category->refresh()->toArray()]);
    }

    public function imageTypes(): array
    {
        return $this->success(ImageType::query()->with('category')->orderBy('sort_order')->paginate(50)->toArray());
    }

    public function storeImageType(Request $request): array
    {
        return $this->success(['image_type' => ImageType::query()->create($this->validateImageType($request))->toArray()]);
    }

    public function updateImageType(Request $request, ImageType $imageType): array
    {
        $imageType->update($this->validateImageType($request));

        return $this->success(['image_type' => $imageType->refresh()->toArray()]);
    }

    private function validateCategory(Request $request, ?Category $current = null): array
    {
        $data = $request->validate([
            'parent_id' => ['nullable', 'integer'],
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['nullable', 'string', 'max:100'],
            'cover_url' => ['nullable', 'string'],
            'level' => ['nullable', 'integer', 'min:1', 'max:2'],
            'sort_order' => ['nullable', 'integer'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        if (empty($data['parent_id'])) {
            $data['parent_id'] = null;
            $data['level'] = 1;

            return $data;
        }

        $parent = Category::query()->find($data['parent_id']);

        if (! $parent) {
            throw ValidationException::withMessages([
                'parent_id' => 'Parent category does not exist.',
            ]);
        }

        if ($current && (int) $parent->id === (int) $current->id) {
            throw ValidationException::withMessages([
                'parent_id' => 'Category cannot be its own parent.',
            ]);
        }

        if ((int) $parent->level !== 1) {
            throw ValidationException::withMessages([
                'parent_id' => 'Only level-1 categories may have children. Level 3 is forbidden.',
            ]);
        }

        $data['level'] = 2;

        return $data;
    }

    private function validateImageType(Request $request): array
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer'],
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['nullable', 'string', 'max:100'],
            'example_image_url' => ['nullable', 'string'],
            'description' => ['nullable', 'string'],
            'price_diamonds' => ['required', 'integer', 'min:0'],
            'prompt_template' => ['required', 'string'],
            'output_params' => ['nullable'],
            'sort_order' => ['nullable', 'integer'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        if (! Category::query()->whereKey($data['category_id'])->exists()) {
            throw ValidationException::withMessages([
                'category_id' => 'Category does not exist.',
            ]);
        }

        if (isset($data['output_params']) && is_string($data['output_params'])) {
            $decoded = json_decode($data['output_params'], true);

            if (! is_array($decoded)) {
                throw ValidationException::withMessages([
                    'output_params' => 'Output params must be valid JSON object or array.',
                ]);
            }

            $data['output_params'] = $decoded;
        }

        return $data;
    }
}
