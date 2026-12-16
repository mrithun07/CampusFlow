<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ComplaintResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $staffKey = $this->assignedStaff?->staffProfile?->legacy_key
            ?: ($this->assigned_staff_id ? (string) $this->assigned_staff_id : null);

        return [
            'id' => $this->ticket_code,
            'numericId' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'priority' => $this->priority,
            'status' => $this->status,
            'hostelBlock' => $this->hostel_block,
            'roomNumber' => $this->room_number,
            'floor' => $this->floor,
            'studentId' => $this->student?->code ?: (string) $this->student_id,
            'studentName' => $this->student?->name ?? 'Resident',
            'studentCode' => $this->student?->code ?? '',
            'studentPhone' => $this->student?->phone ?? 'On File',
            'preferredSlot' => $this->preferred_slot,
            'assignedStaffId' => $staffKey,
            'isDemo' => (bool) $this->is_demo,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
            'slaDueAt' => $this->sla_due_at?->toIso8601String(),
            'resolvedAt' => $this->resolved_at?->toIso8601String(),
            'wardenApproval' => [
                'status' => $this->approval_status ?? 'none',
                'reason' => $this->approval_reason ?? '',
                'note' => $this->approval_note ?? '',
                'reviewedBy' => $this->approvedByUser?->name ?? '',
                'reviewedAt' => $this->approved_at?->toIso8601String(),
            ],
            'rating' => $this->rating,
            'studentFeedback' => $this->student_feedback ?? '',
            'partsUsed' => $this->parts_used ?? [],
            'attachments' => $this->whenLoaded('attachments', fn () => $this->attachments->map(fn ($att) => [
                'id' => $att->id,
                'name' => $att->file_name,
                'url' => $att->publicUrl() ?? '',
                'sizeLabel' => $att->size_bytes > 0
                    ? max(1, (int) round($att->size_bytes / 1024)).' KB'
                    : '',
            ])->values()),
            'timeline' => $this->whenLoaded('timelineEvents', fn () => $this->timelineEvents->map(fn ($event) => [
                'id' => 'tl-'.$event->id,
                'status' => $event->status,
                'label' => $event->label,
                'note' => $event->note,
                'actor' => $event->actor_name,
                'timestamp' => ($event->event_at ?? $event->created_at)?->toIso8601String(),
            ])->values()),
        ];
    }
}
