<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MaintenanceCategory;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = MaintenanceCategory::query()->orderBy('id')->get()->map(fn ($cat) => [
            'id' => $cat->slug,
            'label' => $cat->label,
            'shortLabel' => $cat->short_label,
            'slaHours' => $cat->sla_hours,
            'description' => $cat->description,
            'accent' => $cat->accent,
            'iconTile' => $cat->icon_tile,
            'barColor' => $cat->bar_color,
            'chartColor' => $cat->chart_color,
        ]);

        return response()->json(['data' => $categories]);
    }
}
