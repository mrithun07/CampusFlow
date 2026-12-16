<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ComplaintTimelineEvent extends Model
{
    use HasFactory;

    protected $fillable = [
        'complaint_id',
        'status',
        'label',
        'note',
        'actor_id',
        'actor_name',
        'is_demo',
        'event_at',
    ];

    protected function casts(): array
    {
        return [
            'is_demo' => 'boolean',
            'event_at' => 'datetime',
        ];
    }

    public function complaint(): BelongsTo
    {
        return $this->belongsTo(Complaint::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
