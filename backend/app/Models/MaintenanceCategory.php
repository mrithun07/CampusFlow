<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MaintenanceCategory extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'label',
        'short_label',
        'sla_hours',
        'description',
        'accent',
        'icon_tile',
        'bar_color',
        'chart_color',
    ];

    protected function casts(): array
    {
        return [
            'sla_hours' => 'integer',
        ];
    }
}
