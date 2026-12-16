<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StaffResource;
use App\Models\Complaint;
use App\Models\StaffProfile;
use App\Support\WoxsenHostels;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $range = in_array($request->query('range'), ['7d', '30d', '90d'], true)
            ? $request->query('range')
            : '30d';

        $complaints = Complaint::query()->get();

        $total = $complaints->count();
        $resolved = $complaints->whereIn('status', ['resolved', 'verified'])->count();
        $verified = $complaints->where('status', 'verified')->count();
        $pendingApprovals = $complaints->where('status', 'resolved')->count();
        $open = $complaints->whereNotIn('status', ['resolved', 'verified'])->count();

        $rated = $complaints->whereNotNull('rating');
        $avgRating = $rated->count() > 0 ? round((float) $rated->avg('rating'), 2) : null;

        $categories = collect(WoxsenHostels::CATEGORIES)->map(fn ($cat) => [
            'id' => $cat['slug'],
            'name' => $cat['short_label'],
            'tickets' => $complaints->where('category', $cat['slug'])->count(),
            'color' => $cat['chart_color'],
        ])->values();

        $hostelComparison = collect(['boys' => WoxsenHostels::BOYS_HOSTELS, 'girls' => WoxsenHostels::GIRLS_HOSTELS])
            ->map(fn ($blocks) => collect($blocks)->map(function ($name) use ($complaints) {
                $items = $complaints->where('hostel_block', $name);

                return [
                    'block' => $name,
                    'open' => $items->whereNotIn('status', ['resolved', 'verified'])->count(),
                    'resolved' => $items->whereIn('status', ['resolved', 'verified'])->count(),
                ];
            })->values());

        $staff = StaffProfile::query()->with('user')->get()->map(function (StaffProfile $profile) use ($complaints) {
            $userId = $profile->user_id;
            $active = $complaints->where('assigned_staff_id', $userId)
                ->whereNotIn('status', ['resolved', 'verified'])
                ->count();
            $completed = $complaints->where('assigned_staff_id', $userId)
                ->whereIn('status', ['resolved', 'verified'])
                ->count();
            $profile->setAttribute('active_jobs_count', $active);
            $profile->setAttribute('completed_jobs_count', $completed);

            return $profile;
        });

        $days = $range === '7d' ? 7 : ($range === '90d' ? 14 : 10);
        $trend = collect(range($days - 1, 0))->map(function (int $daysAgo) use ($complaints) {
            $date = now()->subDays($daysAgo);
            $dayStr = $date->format('Y-m-d');
            $submitted = $complaints->filter(fn ($c) => $c->created_at?->format('Y-m-d') === $dayStr)->count();
            $fixed = $complaints->filter(fn ($c) => $c->resolved_at?->format('Y-m-d') === $dayStr)->count();

            return [
                'period' => $date->format('M d'),
                'submitted' => $submitted,
                'resolved' => $fixed,
            ];
        })->values();

        return response()->json([
            'range' => $range,
            'summary' => [
                'total' => $total,
                'open' => $open,
                'resolved' => $resolved,
                'verified' => $verified,
                'pendingApprovals' => $pendingApprovals,
                'avgRating' => $avgRating,
            ],
            'categories' => $categories,
            'hostelComparison' => $hostelComparison,
            'staffLeaderboard' => StaffResource::collection($staff),
            'trend' => $trend,
        ]);
    }
}
