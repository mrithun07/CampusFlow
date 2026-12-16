<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class ProfileController extends Controller
{
    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $updates = [];
        if (array_key_exists('name', $data)) {
            $updates['name'] = trim($data['name']);
        }
        if (array_key_exists('gender', $data)) {
            $updates['gender'] = $data['gender'];
        }
        if (array_key_exists('hostelBlock', $data)) {
            $updates['hostel_block'] = $data['hostelBlock'];
        }
        if (array_key_exists('roomNumber', $data)) {
            $updates['room_number'] = Str::trim((string) $data['roomNumber']) ?: 'Configurable';
        }
        if (array_key_exists('floor', $data)) {
            $updates['floor'] = Str::trim((string) $data['floor']) ?: 'Configurable';
        }
        if (array_key_exists('phone', $data)) {
            $updates['phone'] = Str::trim((string) $data['phone']) ?: 'On File';
        }

        $user->update($updates);

        return response()->json([
            'message' => 'Hostel room configuration saved.',
            'user' => new UserResource($user->fresh()),
        ]);
    }
}
