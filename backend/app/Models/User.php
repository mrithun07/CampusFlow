<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'code',
    'name',
    'email',
    'password',
    'role',
    'gender',
    'department',
    'hostel_block',
    'room_number',
    'floor',
    'phone',
    'initials',
    'is_demo',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_demo' => 'boolean',
        ];
    }

    public function staffProfile(): HasOne
    {
        return $this->hasOne(StaffProfile::class);
    }

    public function submittedComplaints(): HasMany
    {
        return $this->hasMany(Complaint::class, 'student_id');
    }

    public function assignedComplaints(): HasMany
    {
        return $this->hasMany(Complaint::class, 'assigned_staff_id');
    }

    public function hasRole(string|array $roles): bool
    {
        $allowed = is_array($roles) ? $roles : [$roles];
        if (in_array($this->role, $allowed, true)) {
            return true;
        }
        // Treat 'admin' as having 'warden' administrative capabilities
        if ($this->role === 'admin' && in_array('warden', $allowed, true)) {
            return true;
        }

        return false;
    }

    public function isWardenOrAdmin(): bool
    {
        return in_array($this->role, ['warden', 'admin'], true);
    }
}
