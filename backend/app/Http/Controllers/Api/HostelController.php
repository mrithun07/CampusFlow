<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\HostelBlockResource;
use App\Http\Resources\HostelRoomResource;
use App\Models\HostelBlock;
use App\Models\HostelRoom;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class HostelController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $gender = $request->query('gender');

        $blocks = HostelBlock::query()
            ->with('rooms')
            ->withCount(['complaints as open_complaints_count' => function ($q) {
                $q->whereNotIn('status', ['resolved', 'verified']);
            }])
            ->when(in_array($gender, ['boys', 'girls'], true), fn ($q) => $q->where('gender', $gender))
            ->orderBy('gender')
            ->orderBy('id')
            ->get();

        return response()->json([
            'boys' => HostelBlockResource::collection($blocks->where('gender', 'boys')->values()),
            'girls' => HostelBlockResource::collection($blocks->where('gender', 'girls')->values()),
            'blocks' => HostelBlockResource::collection($blocks),
        ]);
    }

    public function storeRoom(Request $request, HostelBlock $hostelBlock): JsonResponse
    {
        $validated = $request->validate([
            'roomNumber' => [
                'required',
                'string',
                'max:64',
                Rule::unique('hostel_rooms', 'room_number')->where(
                    fn ($q) => $q->where('hostel_block_id', $hostelBlock->id)
                ),
            ],
            'floor' => ['nullable', 'string', 'max:64'],
            'roomType' => ['nullable', Rule::in(['student_room', 'common_area', 'study_hall', 'washroom'])],
        ]);

        $room = HostelRoom::create([
            'hostel_block_id' => $hostelBlock->id,
            'room_number' => trim($validated['roomNumber']),
            'floor' => trim($validated['floor'] ?? '') ?: 'Configurable',
            'room_type' => $validated['roomType'] ?? 'student_room',
            'is_active' => true,
        ]);

        return response()->json([
            'message' => "Room {$room->room_number} registered under {$hostelBlock->name}.",
            'data' => new HostelRoomResource($room),
        ], 201);
    }

    public function updateRoom(Request $request, HostelBlock $hostelBlock, HostelRoom $room): JsonResponse
    {
        abort_if($room->hostel_block_id !== $hostelBlock->id, 404);

        $validated = $request->validate([
            'roomNumber' => [
                'sometimes',
                'string',
                'max:64',
                Rule::unique('hostel_rooms', 'room_number')
                    ->where(fn ($q) => $q->where('hostel_block_id', $hostelBlock->id))
                    ->ignore($room->id),
            ],
            'floor' => ['sometimes', 'nullable', 'string', 'max:64'],
            'roomType' => ['sometimes', Rule::in(['student_room', 'common_area', 'study_hall', 'washroom'])],
            'isActive' => ['sometimes', 'boolean'],
        ]);

        $room->update([
            'room_number' => isset($validated['roomNumber']) ? trim($validated['roomNumber']) : $room->room_number,
            'floor' => array_key_exists('floor', $validated)
                ? (trim((string) $validated['floor']) ?: 'Configurable')
                : $room->floor,
            'room_type' => $validated['roomType'] ?? $room->room_type,
            'is_active' => $validated['isActive'] ?? $room->is_active,
        ]);

        return response()->json([
            'message' => 'Hostel room configuration updated.',
            'data' => new HostelRoomResource($room->fresh()),
        ]);
    }

    public function destroyRoom(HostelBlock $hostelBlock, HostelRoom $room): JsonResponse
    {
        abort_if($room->hostel_block_id !== $hostelBlock->id, 404);
        $room->delete();

        return response()->json([
            'message' => 'Hostel room entry removed.',
        ]);
    }
}
