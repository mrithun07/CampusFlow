<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterStudentRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $identifier = strtolower(trim($request->string('identifier')->value()));
        $password = $request->string('password')->value();
        $requestedRole = $request->input('role');

        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$identifier])
            ->orWhereRaw('LOWER(code) = ?', [$identifier])
            ->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            return response()->json([
                'message' => 'Invalid credentials. Please check your Woxsen ID/email and password.',
            ], 401);
        }

        if ($requestedRole && ! $user->hasRole($requestedRole)) {
            return response()->json([
                'message' => "Account belongs to '{$user->role}' portal rather than '{$requestedRole}'.",
            ], 403);
        }

        $token = $user->createToken('campusflow-api')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
        ]);
    }

    public function register(RegisterStudentRequest $request): JsonResponse
    {
        $data = $request->validated();
        $cleanName = trim($data['name']);
        $words = preg_split('/\s+/', $cleanName) ?: [];
        $initials = collect($words)
            ->take(2)
            ->map(fn ($part) => strtoupper(substr($part, 0, 1)))
            ->implode('') ?: 'WU';

        $user = User::create([
            'code' => 'WU-'.now()->format('Y').'-'.random_int(1000, 9999),
            'name' => $cleanName,
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
            'role' => 'student',
            'gender' => $data['gender'],
            'department' => 'Woxsen University Resident',
            'hostel_block' => $data['hostelBlock'],
            'room_number' => Str::trim($data['roomNumber'] ?? '') ?: 'Configurable',
            'floor' => Str::trim($data['floor'] ?? '') ?: 'Configurable',
            'phone' => Str::trim($data['phone'] ?? '') ?: 'On File',
            'initials' => $initials,
            'is_demo' => false,
        ]);

        $token = $user->createToken('campusflow-api')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
        ], 201);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($request->user()),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }
}
