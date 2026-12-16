<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAnnouncementRequest;
use App\Http\Resources\AnnouncementResource;
use App\Models\Announcement;
use App\Support\WoxsenHostels;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnnouncementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $scopeFilter = $request->query('scope');

        $items = Announcement::query()
            ->orderByDesc('effective_date')
            ->orderByDesc('id')
            ->get()
            ->filter(function (Announcement $item) use ($user, $scopeFilter) {
                if ($user->role === 'student' && $user->hostel_block) {
                    if (! $item->targetsHostelBlock($user->hostel_block)) {
                        return false;
                    }
                }
                if ($scopeFilter && $scopeFilter !== 'all' && $item->target_scope !== $scopeFilter) {
                    return false;
                }

                return true;
            })
            ->values();

        return response()->json([
            'data' => AnnouncementResource::collection($items),
        ]);
    }

    public function store(StoreAnnouncementRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $targetBlocks = match ($data['targetScope']) {
            'boys' => WoxsenHostels::BOYS_HOSTELS,
            'girls' => WoxsenHostels::GIRLS_HOSTELS,
            'specific' => array_values(array_unique($data['targetBlocks'] ?? [])),
            default => [],
        };

        $announcement = Announcement::create([
            'slug' => 'ann-'.now()->timestamp.random_int(10, 99),
            'title' => trim($data['title']),
            'description' => trim($data['description']),
            'effective_date' => $data['date'] ?? now()->format('Y-m-d'),
            'priority' => $data['priority'],
            'target_scope' => $data['targetScope'],
            'target_blocks' => $targetBlocks,
            'created_by' => $user->id,
            'created_by_name' => $user->name,
            'is_demo' => false,
        ]);

        return response()->json([
            'message' => 'Announcement published.',
            'data' => new AnnouncementResource($announcement),
        ], 201);
    }

    public function update(StoreAnnouncementRequest $request, Announcement $announcement): JsonResponse
    {
        $data = $request->validated();
        $targetBlocks = match ($data['targetScope']) {
            'boys' => WoxsenHostels::BOYS_HOSTELS,
            'girls' => WoxsenHostels::GIRLS_HOSTELS,
            'specific' => array_values(array_unique($data['targetBlocks'] ?? [])),
            default => [],
        };

        $announcement->update([
            'title' => trim($data['title']),
            'description' => trim($data['description']),
            'effective_date' => $data['date'] ?? $announcement->effective_date?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'priority' => $data['priority'],
            'target_scope' => $data['targetScope'],
            'target_blocks' => $targetBlocks,
            'is_demo' => false,
        ]);

        return response()->json([
            'message' => 'Announcement updated.',
            'data' => new AnnouncementResource($announcement->fresh()),
        ]);
    }

    public function destroy(Announcement $announcement): JsonResponse
    {
        $announcement->delete();

        return response()->json([
            'message' => 'Announcement deleted.',
        ]);
    }
}
