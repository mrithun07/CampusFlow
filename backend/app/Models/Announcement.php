<?php

namespace App\Models;

use App\Support\WoxsenHostels;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Announcement extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'title',
        'description',
        'effective_date',
        'priority',
        'target_scope',
        'target_blocks',
        'created_by',
        'created_by_name',
        'is_demo',
    ];

    protected function casts(): array
    {
        return [
            'effective_date' => 'date:Y-m-d',
            'target_blocks' => 'array',
            'is_demo' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function targetsHostelBlock(?string $hostelBlock): bool
    {
        if ($this->target_scope === 'all') {
            return true;
        }
        if (! $hostelBlock) {
            return false;
        }
        $gender = WoxsenHostels::genderForHostel($hostelBlock);
        if ($this->target_scope === 'boys') {
            return $gender === 'boys';
        }
        if ($this->target_scope === 'girls') {
            return $gender === 'girls';
        }

        return in_array($hostelBlock, $this->target_blocks ?? [], true);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return $this->where($field, $value)->firstOrFail();
        }

        return $this->where('slug', $value)
            ->when(is_numeric($value), fn ($q) => $q->orWhere('id', (int) $value))
            ->firstOrFail();
    }
}
