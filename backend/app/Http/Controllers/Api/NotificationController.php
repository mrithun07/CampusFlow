<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Complaint;
use App\Models\UserNotificationRead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $readKeys = UserNotificationRead::query()
            ->where('user_id', $user->id)
            ->pluck('notification_key')
            ->all();
        $readSet = array_flip($readKeys);

        $announcements = Announcement::query()
            ->orderByDesc('effective_date')
            ->orderByDesc('id')
            ->get()
            ->filter(fn (Announcement $item) => $user->role === 'student'
                ? $item->targetsHostelBlock($user->hostel_block)
                : true)
            ->map(function (Announcement $item) use ($readSet) {
                $key = $item->slug ?: 'ann-'.$item->id;

                return [
                    'id' => $key,
                    'title' => $item->title,
                    'detail' => $item->description,
                    'priority' => $item->priority,
                    'targetLabel' => $item->target_scope === 'all'
                        ? 'All Hostels'
                        : ($item->target_scope === 'boys'
                            ? 'Boys Hostels'
                            : ($item->target_scope === 'girls'
                                ? 'Girls Hostels'
                                : implode(', ', $item->target_blocks ?? []))),
                    'timestamp' => ($item->updated_at ?? $item->created_at)?->toIso8601String(),
                    'kind' => 'announcement',
                    'isDemo' => (bool) $item->is_demo,
                    'isRead' => isset($readSet[$key]),
                ];
            });

        $complaintQuery = Complaint::query()->with('timelineEvents');
        if ($user->role === 'student') {
            $complaintQuery->where('student_id', $user->id);
        } elseif ($user->role === 'staff') {
            $complaintQuery->where('assigned_staff_id', $user->id);
        }

        $ticketEvents = $complaintQuery->get()->flatMap(function (Complaint $complaint) use ($readSet) {
            return $complaint->timelineEvents->map(function ($event) use ($complaint, $readSet) {
                $key = "{$complaint->ticket_code}-tl-{$event->id}";

                return [
                    'id' => $key,
                    'ticketId' => $complaint->ticket_code,
                    'title' => "{$complaint->ticket_code} · {$event->label}",
                    'detail' => $event->note,
                    'actor' => $event->actor_name,
                    'timestamp' => ($event->event_at ?? $event->created_at)?->toIso8601String(),
                    'kind' => 'ticket',
                    'isDemo' => (bool) $event->is_demo,
                    'isRead' => isset($readSet[$key]),
                ];
            });
        });

        $merged = $announcements
            ->concat($ticketEvents)
            ->sortByDesc(fn ($row) => strtotime((string) ($row['timestamp'] ?? '1970-01-01')))
            ->values();

        return response()->json([
            'data' => $merged,
        ]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'keys' => ['required', 'array', 'min:1'],
            'keys.*' => ['required', 'string', 'max:120'],
        ]);

        $now = now();
        foreach (array_unique($validated['keys']) as $key) {
            UserNotificationRead::updateOrCreate(
                ['user_id' => $user->id, 'notification_key' => $key],
                ['read_at' => $now]
            );
        }

        return response()->json([
            'message' => 'Notifications marked as read.',
        ]);
    }
}
