<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StaffResource;
use App\Models\StaffProfile;
use App\Support\WoxsenHostels;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $spec = $request->query('specialization');
        $availability = $request->query('availability');
        $staffFilter = $request->query('technician');

        $profiles = StaffProfile::query()
            ->with('user')
            ->get()
            ->map(function (StaffProfile $profile) {
                $user = $profile->user;
                $activeCount = $user
                    ? $user->assignedComplaints()->whereNotIn('status', ['resolved', 'verified'])->count()
                    : 0;
                $completedCount = $user
                    ? $user->assignedComplaints()->whereIn('status', ['resolved', 'verified'])->count()
                    : 0;
                $profile->setAttribute('active_jobs_count', $activeCount);
                $profile->setAttribute('completed_jobs_count', $completedCount);

                return $profile;
            })
            ->filter(function (StaffProfile $profile) use ($spec, $availability, $staffFilter) {
                if ($staffFilter && $staffFilter !== 'all') {
                    $matches = $profile->legacy_key === $staffFilter
                        || $profile->staff_code === $staffFilter
                        || (string) $profile->user_id === (string) $staffFilter;
                    if (! $matches) {
                        return false;
                    }
                }
                if ($spec && $spec !== 'all' && ! in_array($spec, $profile->specialties ?? [], true)) {
                    return false;
                }
                if ($availability === 'available' && ! WoxsenHostels::isStaffAvailable($profile->duty_status)) {
                    return false;
                }
                if ($availability === 'unavailable' && WoxsenHostels::isStaffAvailable($profile->duty_status)) {
                    return false;
                }

                return true;
            })
            ->values();

        return response()->json([
            'data' => StaffResource::collection($profiles),
        ]);
    }

    public function updateDutyStatus(Request $request, string $staffIdentifier): JsonResponse
    {
        $profile = StaffProfile::findByIdentifier($staffIdentifier);
        if (! $profile) {
            return response()->json(['message' => 'Technician profile not found.'], 404);
        }

        $actor = $request->user();
        if (! $actor->isWardenOrAdmin() && $actor->id !== $profile->user_id) {
            return response()->json(['message' => 'Forbidden: cannot update another technician status.'], 403);
        }

        $validated = $request->validate([
            'dutyStatus' => ['required', Rule::in(['on_duty', 'on_site', 'break', 'off_duty'])],
        ]);

        $dutyStatus = $validated['dutyStatus'];
        $attendanceStatus = WoxsenHostels::DUTY_STATES[$dutyStatus] ?? 'present';

        $profile->update([
            'duty_status' => $dutyStatus,
            'attendance_status' => $attendanceStatus,
        ]);

        return response()->json([
            'message' => 'Technician availability updated.',
            'data' => new StaffResource($profile->fresh('user')),
        ]);
    }
}
