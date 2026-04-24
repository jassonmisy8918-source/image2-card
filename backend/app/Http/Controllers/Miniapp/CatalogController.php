<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\ImageType;
use App\Services\CatalogService;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function categoryTree(CatalogService $catalog): array
    {
        return $this->success(['items' => $catalog->categoryTree()]);
    }

    public function imageTypes(Request $request, CatalogService $catalog): array
    {
        return $this->success($catalog->imageTypes($request->query()));
    }

    public function imageType(ImageType $imageType, CatalogService $catalog): array
    {
        return $this->success($catalog->imageType($imageType));
    }
}

