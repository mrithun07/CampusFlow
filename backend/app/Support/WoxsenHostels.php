<?php

namespace App\Support;

final class WoxsenHostels
{
    public const BOYS_HOSTELS = [
        'B-Block',
        'Tower 1',
        'Tower 2',
        'Tower 3',
        'Tower 5',
    ];

    public const GIRLS_HOSTELS = [
        'A-Block',
        'C-Block',
        'D-Block',
        'E-Block',
        'F-Block',
        'Tower 4',
        'Tower 6',
    ];

    public const PRIORITY_SLA_HOURS = [
        'low' => 48,
        'medium' => 24,
        'high' => 8,
        'emergency' => 2,
    ];

    public const CATEGORIES = [
        [
            'slug' => 'electrical',
            'label' => 'Electrical & Lighting',
            'short_label' => 'Electrical',
            'sla_hours' => 8,
            'description' => 'Switches, ceiling fans, MCB trips, corridor lights, power sockets',
            'accent' => 'text-amber-950 bg-amber-100 border-amber-300',
            'icon_tile' => 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/30',
            'bar_color' => 'from-amber-500 to-orange-400',
            'chart_color' => '#D97706',
        ],
        [
            'slug' => 'plumbing',
            'label' => 'Plumbing & Water',
            'short_label' => 'Plumbing',
            'sla_hours' => 6,
            'description' => 'Leaking taps, blocked drains, overhead tanks, geysers, flush valves',
            'accent' => 'text-sky-950 bg-sky-100 border-sky-300',
            'icon_tile' => 'bg-gradient-to-br from-sky-600 to-cyan-500 text-white shadow-sky-500/30',
            'bar_color' => 'from-sky-600 to-cyan-400',
            'chart_color' => '#0284C7',
        ],
        [
            'slug' => 'network',
            'label' => 'Wi-Fi & Network',
            'short_label' => 'Wi-Fi / LAN',
            'sla_hours' => 12,
            'description' => 'Access point drops, LAN port dead, slow hostel subnet speeds',
            'accent' => 'text-blue-950 bg-blue-100 border-blue-300',
            'icon_tile' => 'bg-gradient-to-br from-blue-700 to-indigo-600 text-white shadow-blue-600/30',
            'bar_color' => 'from-blue-700 to-blue-500',
            'chart_color' => '#1D4ED8',
        ],
        [
            'slug' => 'carpentry',
            'label' => 'Carpentry & Furniture',
            'short_label' => 'Carpentry',
            'sla_hours' => 24,
            'description' => 'Door hinges, window latches, study desks, almirah locks, bed frames',
            'accent' => 'text-orange-950 bg-orange-100 border-orange-300',
            'icon_tile' => 'bg-gradient-to-br from-orange-600 to-amber-500 text-white shadow-orange-500/30',
            'bar_color' => 'from-orange-500 to-amber-400',
            'chart_color' => '#EA580C',
        ],
        [
            'slug' => 'hvac',
            'label' => 'AC, Fans & Ventilation',
            'short_label' => 'HVAC / Cooling',
            'sla_hours' => 12,
            'description' => 'Common room AC, exhaust fans, desert coolers, thermostatic noise',
            'accent' => 'text-teal-950 bg-teal-100 border-teal-300',
            'icon_tile' => 'bg-gradient-to-br from-teal-600 to-cyan-500 text-white shadow-teal-500/30',
            'bar_color' => 'from-teal-600 to-cyan-400',
            'chart_color' => '#0D9488',
        ],
        [
            'slug' => 'housekeeping',
            'label' => 'Sanitation & Common Areas',
            'short_label' => 'Housekeeping',
            'sla_hours' => 10,
            'description' => 'Corridor cleaning, pest control, water dispenser sanitation, waste bins',
            'accent' => 'text-emerald-950 bg-emerald-100 border-emerald-300',
            'icon_tile' => 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-emerald-500/30',
            'bar_color' => 'from-emerald-600 to-teal-400',
            'chart_color' => '#059669',
        ],
    ];

    public const DUTY_STATES = [
        'on_duty' => 'present',
        'on_site' => 'present',
        'break' => 'break',
        'off_duty' => 'absent',
    ];

    public static function allHostels(): array
    {
        return array_merge(self::BOYS_HOSTELS, self::GIRLS_HOSTELS);
    }

    public static function genderForHostel(?string $hostelName): ?string
    {
        if (! $hostelName) {
            return null;
        }
        if (in_array($hostelName, self::BOYS_HOSTELS, true)) {
            return 'boys';
        }
        if (in_array($hostelName, self::GIRLS_HOSTELS, true)) {
            return 'girls';
        }

        return null;
    }

    public static function hostelsForGender(?string $gender): array
    {
        return match ($gender) {
            'boys' => self::BOYS_HOSTELS,
            'girls' => self::GIRLS_HOSTELS,
            default => self::allHostels(),
        };
    }

    public static function matchesGender(?string $gender, ?string $hostelName): bool
    {
        $expected = self::genderForHostel($hostelName);

        return $expected !== null && $expected === $gender;
    }

    public static function isStaffAvailable(?string $dutyStatus): bool
    {
        return in_array($dutyStatus, ['on_duty', 'on_site'], true);
    }
}
