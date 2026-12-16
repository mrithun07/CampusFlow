<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'legacy_key',
        'staff_code',
        'role_title',
        'specialties',
        'blocks_covered',
        'duty_status',
        'attendance_status',
        'shift_label',
        'avg_resolution_hours',
        'sla_compliance',
        'max_concurrent_jobs',
        'baseline_resolved_month',
        'rating',
    ];

    protected function casts(): array
    {
        return [
            'specialties' => 'array',
            'blocks_covered' => 'array',
            'avg_resolution_hours' => 'float',
            'sla_compliance' => 'integer',
            'max_concurrent_jobs' => 'integer',
            'baseline_resolved_month' => 'integer',
            'rating' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function findByIdentifier(int|string $identifier): ?self
    {
        return static::with('user')
            ->where('legacy_key', (string) $identifier)
            ->orWhere('staff_code', (string) $identifier)
            ->when(is_numeric($identifier), fn ($q) => $q
                ->orWhere('user_id', (int) $identifier)
                ->orWhere('id', (int) $identifier))
            ->first();
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return $this->where($field, $value)->firstOrFail();
        }

        return static::findByIdentifier($value) ?? abort(404);
    }
}
