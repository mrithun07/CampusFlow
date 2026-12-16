<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreComplaintRequest;
use App\Http\Resources\ComplaintResource;
use App\Models\Complaint;
use App\Models\HostelBlock;
use App\Models\StaffProfile;
use App\Support\AttachmentStorage;
use App\Support\WoxsenHostels;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ComplaintController extends Controller
{
    private function loadComplaintRelations(Complaint $complaint): Complaint
    {
        return $complaint->load([
            'student',
            'assignedStaff.staffProfile',
            'approvedByUser',
            'attachments',
            'timelineEvents',
        ]);
    }

    private function canAccessComplaint($user, Complaint $complaint): bool
    {
        if ($user->isWardenOrAdmin()) {
            return true;
        }
        if ($user->role === 'staff') {
            return $complaint->assigned_staff_id === $user->id;
        }

        return $complaint->student_id === $user->id;
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $q = strtolower(trim((string) $request->query('q', '')));
        $gender = $request->query('gender');
        $block = $request->query('block');
        $category = $request->query('category');
        $priority = $request->query('priority');
        $status = $request->query('status');
        $unassigned = filter_var($request->query('unassigned', false), FILTER_VALIDATE_BOOLEAN);
        $overdueOnly = filter_var($request->query('overdue', false), FILTER_VALIDATE_BOOLEAN);

        $query = Complaint::query()
            ->with(['student', 'assignedStaff.staffProfile', 'approvedByUser', 'attachments', 'timelineEvents'])
            ->orderByDesc('id');

        if ($user->role === 'student') {
            $query->where('student_id', $user->id);
        } elseif ($user->role === 'staff') {
            $query->where('assigned_staff_id', $user->id);
        }

        if ($gender && in_array($gender, ['boys', 'girls'], true)) {
            $query->whereIn('hostel_block', WoxsenHostels::hostelsForGender($gender));
        }
        if ($block && $block !== 'all') {
            $query->where('hostel_block', $block);
        }
        if ($category && $category !== 'all') {
            $query->where('category', $category);
        }
        if ($priority && $priority !== 'all') {
            $query->where('priority', $priority);
        }
        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }
        if ($unassigned) {
            $query->whereNull('assigned_staff_id');
        }
        if ($overdueOnly) {
            $query->whereNotIn('status', ['resolved', 'verified'])
                ->where(function ($sub) {
                    $sub->where('priority', 'emergency')
                        ->orWhere('sla_due_at', '<=', now()->addMinutes(150));
                });
        }
        if ($q !== '') {
            $query->where(function ($sub) use ($q) {
                $like = '%'.$q.'%';
                $sub->whereRaw('LOWER(ticket_code) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(title) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(hostel_block) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(room_number) LIKE ?', [$like])
                    ->orWhereHas('student', fn ($sq) => $sq->whereRaw('LOWER(name) LIKE ?', [$like]));
            });
        }

        $items = $query->get();

        return response()->json([
            'data' => ComplaintResource::collection($items),
        ]);
    }

    public function store(StoreComplaintRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $complaint = DB::transaction(function () use ($request, $user, $data) {
            $blockModel = HostelBlock::query()->where('name', $data['hostelBlock'])->first();

            $latestId = (int) Complaint::query()->max('id');
            $nextNumber = max(1049, 1040 + $latestId + 1);
            while (Complaint::query()->where('ticket_code', 'CF-'.now()->format('Y').'-'.$nextNumber)->exists()) {
                $nextNumber++;
            }
            $ticketCode = 'CF-'.now()->format('Y').'-'.$nextNumber;

            $slaHours = WoxsenHostels::PRIORITY_SLA_HOURS[$data['priority']] ?? 24;

            $complaint = Complaint::create([
                'ticket_code' => $ticketCode,
                'title' => trim($data['title']),
                'description' => trim($data['description']),
                'category' => $data['category'],
                'priority' => $data['priority'],
                'status' => 'submitted',
                'hostel_block_id' => $blockModel?->id,
                'hostel_block' => $data['hostelBlock'],
                'room_number' => trim($data['roomNumber']),
                'floor' => trim((string) ($data['floor'] ?? '')) ?: 'Configurable',
                'student_id' => $user->id,
                'assigned_staff_id' => null,
                'preferred_slot' => trim((string) ($data['preferredSlot'] ?? '')) ?: 'Anytime',
                'parts_used' => [],
                'sla_due_at' => now()->addHours($slaHours),
                'approval_status' => 'none',
                'is_demo' => false,
            ]);

            foreach ($request->file('photos', []) as $photo) {
                $complaint->attachments()->create(
                    AttachmentStorage::storeUploadedFile($complaint, $photo)
                );
            }

            foreach (array_slice($data['attachments'] ?? [], 0, 3) as $item) {
                $complaint->attachments()->create(
                    AttachmentStorage::storePayloadAttachment($complaint, $item)
                );
            }

            $complaint->timelineEvents()->create([
                'status' => 'submitted',
                'label' => 'Complaint Submitted',
                'note' => "Ticket raised by {$user->name} for {$complaint->hostel_block} ({$complaint->room_number}).",
                'actor_id' => $user->id,
                'actor_name' => $user->name,
                'event_at' => now(),
            ]);

            return $complaint;
        });

        return response()->json([
            'message' => "Ticket {$complaint->ticket_code} submitted.",
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint)),
        ], 201);
    }

    public function show(Request $request, Complaint $complaint): JsonResponse
    {
        if (! $this->canAccessComplaint($request->user(), $complaint)) {
            return response()->json(['message' => 'Forbidden: cannot access this ticket.'], 403);
        }

        return response()->json([
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint)),
        ]);
    }

    public function uploadAttachment(Request $request, Complaint $complaint): JsonResponse
    {
        if (! $this->canAccessComplaint($request->user(), $complaint)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpeg,jpg,png,webp,gif', 'max:5120'],
        ]);

        $attachment = $complaint->attachments()->create(
            AttachmentStorage::storeUploadedFile($complaint, $request->file('photo'))
        );

        return response()->json([
            'message' => 'Photo uploaded cleanly.',
            'attachment' => [
                'id' => $attachment->id,
                'name' => $attachment->file_name,
                'url' => $attachment->publicUrl() ?? '',
                'sizeLabel' => max(1, (int) round($attachment->size_bytes / 1024)).' KB',
            ],
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint)),
        ], 201);
    }

    public function assign(Request $request, Complaint $complaint): JsonResponse
    {
        $validated = $request->validate([
            'staffId' => ['required'],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high', 'emergency'])],
            'wardenNote' => ['nullable', 'string', 'max:600'],
            'confirmUnavailable' => ['sometimes', 'boolean'],
        ]);

        $profile = StaffProfile::findByIdentifier($validated['staffId']);
        if (! $profile || ! $profile->user) {
            return response()->json(['message' => 'Selected technician was not found.'], 404);
        }

        $confirmUnavailable = $request->boolean('confirmUnavailable');
        if (! WoxsenHostels::isStaffAvailable($profile->duty_status) && ! $confirmUnavailable) {
            return response()->json([
                'message' => "{$profile->user->name} is currently unavailable ({$profile->duty_status}). Explicit confirmation is required.",
                'requiresConfirmation' => true,
            ], 422);
        }

        $warden = $request->user();
        DB::transaction(function () use ($complaint, $profile, $validated, $confirmUnavailable, $warden) {
            $nextPriority = $validated['priority'] ?? $complaint->priority;
            $slaHours = WoxsenHostels::PRIORITY_SLA_HOURS[$nextPriority] ?? 24;
            $nextStatus = ($complaint->status === 'submitted' || ! $complaint->assigned_staff_id)
                ? 'assigned'
                : $complaint->status;

            $isReassign = $complaint->assigned_staff_id !== null;
            $overrideText = (! WoxsenHostels::isStaffAvailable($profile->duty_status) && $confirmUnavailable)
                ? ' [Override confirmed for unavailable technician]'
                : '';

            $note = trim((string) ($validated['wardenNote'] ?? ''))
                ?: "Dispatched to {$profile->user->name} (".strtoupper($nextPriority).' priority).';

            $complaint->update([
                'assigned_staff_id' => $profile->user_id,
                'priority' => $nextPriority,
                'sla_due_at' => $complaint->created_at->copy()->addHours($slaHours),
                'status' => $nextStatus,
            ]);

            $complaint->timelineEvents()->create([
                'status' => $nextStatus,
                'label' => $isReassign ? "Reassigned to {$profile->user->name}" : "Assigned to {$profile->user->name}",
                'note' => $note.$overrideText,
                'actor_id' => $warden->id,
                'actor_name' => $warden->name,
                'event_at' => now(),
            ]);
        });

        return response()->json([
            'message' => "Complaint {$complaint->ticket_code} assigned cleanly.",
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint->fresh())),
        ]);
    }

    public function bulkAssign(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'complaintIds' => ['required', 'array', 'min:1'],
            'complaintIds.*' => ['required', 'string'],
            'staffId' => ['required'],
            'wardenNote' => ['nullable', 'string', 'max:600'],
            'confirmUnavailable' => ['sometimes', 'boolean'],
        ]);

        $profile = StaffProfile::findByIdentifier($validated['staffId']);
        if (! $profile || ! $profile->user) {
            return response()->json(['message' => 'Selected technician was not found.'], 404);
        }

        $confirmUnavailable = $request->boolean('confirmUnavailable');
        if (! WoxsenHostels::isStaffAvailable($profile->duty_status) && ! $confirmUnavailable) {
            return response()->json([
                'message' => "{$profile->user->name} is currently unavailable. Confirmation required before bulk assignment.",
                'requiresConfirmation' => true,
            ], 422);
        }

        $warden = $request->user();
        $updated = DB::transaction(function () use ($validated, $profile, $warden) {
            $tickets = Complaint::query()
                ->whereIn('ticket_code', $validated['complaintIds'])
                ->orWhereIn('id', array_filter($validated['complaintIds'], 'is_numeric'))
                ->get();

            foreach ($tickets as $ticket) {
                $nextStatus = ($ticket->status === 'submitted' || ! $ticket->assigned_staff_id)
                    ? 'assigned'
                    : $ticket->status;

                $ticket->update([
                    'assigned_staff_id' => $profile->user_id,
                    'status' => $nextStatus,
                ]);

                $ticket->timelineEvents()->create([
                    'status' => $nextStatus,
                    'label' => "Assigned to {$profile->user->name}",
                    'note' => trim((string) ($validated['wardenNote'] ?? '')) ?: "Batch assigned by {$warden->name}.",
                    'actor_id' => $warden->id,
                    'actor_name' => $warden->name,
                    'event_at' => now(),
                ]);
            }

            return $tickets;
        });

        return response()->json([
            'message' => "Assigned {$updated->count()} ticket(s) to {$profile->user->name}.",
            'data' => ComplaintResource::collection($updated->map(fn ($t) => $this->loadComplaintRelations($t->fresh()))),
        ]);
    }

    public function updateStatus(Request $request, Complaint $complaint): JsonResponse
    {
        $user = $request->user();
        if (! $this->canAccessComplaint($user, $complaint)) {
            return response()->json(['message' => 'Forbidden: cannot update this ticket.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['submitted', 'assigned', 'in_progress', 'awaiting_parts', 'resolved'])],
            'note' => ['nullable', 'string', 'max:1000'],
            'partsUsed' => ['nullable', 'string', 'max:255'],
        ]);

        $nextStatus = $validated['status'];

        if ($user->role === 'student') {
            if ($complaint->status !== 'resolved' || $nextStatus !== 'in_progress') {
                return response()->json([
                    'message' => 'Students can only reopen a completed ticket pending approval.',
                ], 403);
            }
        }

        DB::transaction(function () use ($complaint, $validated, $nextStatus, $user) {
            $mergedParts = $complaint->parts_used ?? [];
            if (! empty(trim((string) ($validated['partsUsed'] ?? '')))) {
                $mergedParts = array_values(array_unique(array_merge($mergedParts, [trim($validated['partsUsed'])])));
            }

            $labelMap = [
                'submitted' => 'Reopened for Triage',
                'assigned' => 'Work Order Acknowledged',
                'in_progress' => $complaint->status === 'in_progress' ? 'Work Progress Update' : 'Work In Progress',
                'awaiting_parts' => 'Awaiting Spare Parts',
                'resolved' => 'Completed · Pending Warden Approval',
            ];

            $updates = [
                'status' => $nextStatus,
                'parts_used' => $mergedParts,
            ];

            if ($nextStatus === 'resolved') {
                $updates['resolved_at'] = now();
                $updates['approval_status'] = 'pending';
                $updates['approval_reason'] = null;
            }

            $complaint->update($updates);

            $complaint->timelineEvents()->create([
                'status' => $nextStatus,
                'label' => $labelMap[$nextStatus] ?? 'Status Updated',
                'note' => trim((string) ($validated['note'] ?? '')) ?: "Ticket moved to {$labelMap[$nextStatus]}.",
                'actor_id' => $user->id,
                'actor_name' => $user->name,
                'event_at' => now(),
            ]);
        });

        return response()->json([
            'message' => "Work order {$complaint->ticket_code} updated.",
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint->fresh())),
        ]);
    }

    public function approve(Request $request, Complaint $complaint): JsonResponse
    {
        if ($complaint->status !== 'resolved') {
            return response()->json([
                'message' => 'Only completed repairs waiting in Resolved state can be approved by the Warden.',
            ], 422);
        }

        $validated = $request->validate([
            'note' => ['nullable', 'string', 'max:600'],
        ]);

        $warden = $request->user();
        DB::transaction(function () use ($complaint, $validated, $warden) {
            $note = trim((string) ($validated['note'] ?? '')) ?: 'Repair quality verified by Warden.';

            $complaint->update([
                'status' => 'verified',
                'approval_status' => 'approved',
                'approval_reason' => null,
                'approval_note' => $note,
                'approved_by' => $warden->id,
                'approved_at' => now(),
                'resolved_at' => $complaint->resolved_at ?? now(),
            ]);

            $complaint->timelineEvents()->create([
                'status' => 'verified',
                'label' => 'Repair Approved by Warden',
                'note' => $note,
                'actor_id' => $warden->id,
                'actor_name' => $warden->name,
                'event_at' => now(),
            ]);
        });

        return response()->json([
            'message' => "Repair {$complaint->ticket_code} approved.",
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint->fresh())),
        ]);
    }

    public function reject(Request $request, Complaint $complaint): JsonResponse
    {
        if ($complaint->status !== 'resolved') {
            return response()->json([
                'message' => 'Only completed repairs awaiting review can be rejected.',
            ], 422);
        }

        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:800'],
        ]);

        $warden = $request->user();
        $reason = trim($validated['reason']);

        DB::transaction(function () use ($complaint, $reason, $warden) {
            $complaint->update([
                'status' => 'in_progress',
                'approval_status' => 'rejected',
                'approval_reason' => $reason,
                'approval_note' => null,
                'approved_by' => $warden->id,
                'approved_at' => now(),
                'resolved_at' => null,
            ]);

            $complaint->timelineEvents()->create([
                'status' => 'in_progress',
                'label' => 'Repair Rejected · Rework Required',
                'note' => "Warden rejected completion: {$reason}",
                'actor_id' => $warden->id,
                'actor_name' => $warden->name,
                'event_at' => now(),
            ]);
        });

        return response()->json([
            'message' => "Repair {$complaint->ticket_code} returned for rework.",
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint->fresh())),
        ]);
    }

    public function verify(Request $request, Complaint $complaint): JsonResponse
    {
        $student = $request->user();
        if ($complaint->student_id !== $student->id) {
            return response()->json(['message' => 'Forbidden: only the reporting student can rate this repair.'], 403);
        }

        if ($complaint->status !== 'verified' || $complaint->approval_status !== 'approved') {
            return response()->json([
                'message' => 'Student rating is unlocked after the Hostel Warden verifies completion.',
            ], 422);
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'feedback' => ['nullable', 'string', 'max:600'],
        ]);

        DB::transaction(function () use ($complaint, $validated, $student) {
            $feedback = trim((string) ($validated['feedback'] ?? ''));

            $complaint->update([
                'rating' => (int) $validated['rating'],
                'student_feedback' => $feedback,
            ]);

            $complaint->timelineEvents()->create([
                'status' => 'verified',
                'label' => "Resident Rated Repair ({$validated['rating']}/5)",
                'note' => $feedback ?: 'Student confirmed repair quality after verification.',
                'actor_id' => $student->id,
                'actor_name' => $student->name,
                'event_at' => now(),
            ]);
        });

        return response()->json([
            'message' => 'Rating submitted cleanly.',
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint->fresh())),
        ]);
    }

    public function addComment(Request $request, Complaint $complaint): JsonResponse
    {
        $user = $request->user();
        if (! $this->canAccessComplaint($user, $complaint)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'note' => ['required', 'string', 'min:2', 'max:1000'],
        ]);

        $complaint->timelineEvents()->create([
            'status' => $complaint->status,
            'label' => 'Progress Note',
            'note' => trim($validated['note']),
            'actor_id' => $user->id,
            'actor_name' => $user->name,
            'event_at' => now(),
        ]);

        $complaint->touch();

        return response()->json([
            'message' => 'Update posted.',
            'data' => new ComplaintResource($this->loadComplaintRelations($complaint->fresh())),
        ]);
    }
}
