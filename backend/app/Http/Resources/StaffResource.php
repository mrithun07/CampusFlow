<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StaffResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->user;

        return [
            'id' => $this->legacy_key ?: (string) $this->user_id,
            'userId' => $this->user_id,
            'profileId' => $this->id,
            'code' => $this->staff_code,
            'name' => $user?->name ?? 'Technician',
            'roleTitle' => $this->role_title,
            'specialties' => $this->specialties ?? [],
            'blocksCovered' => $this->blocks_covered ?? [],
            'dutyStatus' => $this->duty_status,
            'attendanceStatus' => $this->attendance_status,
            'shiftLabel' => $this->shift_label,
            'phone' => $user?->phone ?? 'Campus Dispatch',
            'rating' => (float) $this->rating,
            'resolvedThisMonth' => (int) $this->baseline_resolved_month,
            'avgResolutionHours' => (float) $this->avg_resolution_hours,
            'slaCompliance' => (int) $this->sla_compliance,
            'maxConcurrentJobs' => (int) $this->max_concurrent_jobs,
            'initials' => $user?->initials ?? 'MT',
            'isDemo' => (bool) ($user?->is_demo ?? false),
            'activeJobsCount' => $this->when(
                isset($this->active_jobs_count),
                fn () => (int) $this->active_jobs_count
            ),
            'completedJobsCount' => $this->when(
                isset($this->completed_jobs_count),
                fn () => (int) $this->completed_jobs_count
            ),
        ];
    }
}
