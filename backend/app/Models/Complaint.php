<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Complaint extends Model
{
    use HasFactory;

    protected $fillable = [
        'ticket_code',
        'title',
        'description',
        'category',
        'priority',
        'status',
        'hostel_block_id',
        'hostel_block',
        'room_number',
        'floor',
        'student_id',
        'assigned_staff_id',
        'preferred_slot',
        'parts_used',
        'sla_due_at',
        'resolved_at',
        'approval_status',
        'approval_reason',
        'approval_note',
        'approved_by',
        'approved_at',
        'rating',
        'student_feedback',
        'is_demo',
    ];

    protected function casts(): array
    {
        return [
            'parts_used' => 'array',
            'sla_due_at' => 'datetime',
            'resolved_at' => 'datetime',
            'approved_at' => 'datetime',
            'rating' => 'integer',
            'is_demo' => 'boolean',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function assignedStaff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_staff_id');
    }

    public function approvedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function hostelBlockRef(): BelongsTo
    {
        return $this->belongsTo(HostelBlock::class, 'hostel_block_id');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(ComplaintAttachment::class);
    }

    public function timelineEvents(): HasMany
    {
        return $this->hasMany(ComplaintTimelineEvent::class)->orderBy('id');
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return $this->where($field, $value)->firstOrFail();
        }

        return $this->where('ticket_code', $value)
            ->when(is_numeric($value), fn ($q) => $q->orWhere('id', (int) $value))
            ->firstOrFail();
    }
}
