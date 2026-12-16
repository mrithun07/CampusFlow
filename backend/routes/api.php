<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ComplaintController;
use App\Http\Controllers\Api\HostelController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\StaffController;

Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);

Route::middleware('auth:sanctum')->group(function () {

    // Authentication
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Profile
    Route::patch('/profile', [ProfileController::class, 'update']);

    // Categories
    Route::get('/categories', [CategoryController::class, 'index']);

    // Complaints
    Route::get('/complaints', [ComplaintController::class, 'index']);
    Route::post('/complaints', [ComplaintController::class, 'store']);
    Route::post('/complaints/bulk-assign', [ComplaintController::class, 'bulkAssign']);

    Route::get('/complaints/{complaint}', [ComplaintController::class, 'show']);
    Route::post('/complaints/{complaint}/attachments', [ComplaintController::class, 'uploadAttachment']);
    Route::post('/complaints/{complaint}/assign', [ComplaintController::class, 'assign']);
    Route::patch('/complaints/{complaint}/status', [ComplaintController::class, 'updateStatus']);
    Route::post('/complaints/{complaint}/approve', [ComplaintController::class, 'approve']);
    Route::post('/complaints/{complaint}/reject', [ComplaintController::class, 'reject']);
    Route::post('/complaints/{complaint}/verify', [ComplaintController::class, 'verify']);
    Route::post('/complaints/{complaint}/comments', [ComplaintController::class, 'addComment']);

    // Hostel management
    Route::get('/hostels', [HostelController::class, 'index']);
    Route::post('/hostels/{hostelBlock}/rooms', [HostelController::class, 'storeRoom']);
    Route::patch('/hostels/{hostelBlock}/rooms/{room}', [HostelController::class, 'updateRoom']);
    Route::delete('/hostels/{hostelBlock}/rooms/{room}', [HostelController::class, 'destroyRoom']);

    // Staff management
    Route::get('/staff', [StaffController::class, 'index']);
    Route::patch('/staff/{staffIdentifier}/duty-status', [StaffController::class, 'updateDutyStatus']);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);

    // Announcements
    Route::get('/announcements', [AnnouncementController::class, 'index']);
    Route::post('/announcements', [AnnouncementController::class, 'store']);
    Route::patch('/announcements/{announcement}', [AnnouncementController::class, 'update']);
    Route::delete('/announcements/{announcement}', [AnnouncementController::class, 'destroy']);

    // Analytics
    Route::get('/analytics', [AnalyticsController::class, 'index']);
});
