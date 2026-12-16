<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AnnouncementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $toneMap = [
            'low' => 'blue',
            'medium' => 'teal',
            'high' => 'amber',
            'emergency' => 'rose',
        ];
        $tagMap = [
            'low' => 'Info',
            'medium' => 'Normal',
            'high' => 'Important',
            'emergency' => 'Urgent',
        ];

        return [
            'id' => $this->slug ?: (string) $this->id,
            'numericId' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'detail' => $this->description,
            'date' => $this->effective_date?->format('Y-m-d'),
            'priority' => $this->priority,
            'targetScope' => $this->target_scope,
            'targetBlocks' => $this->target_blocks ?? [],
            'tag' => $this->is_demo ? 'Demo '.$tagMap[$this->priority] : ($tagMap[$this->priority] ?? 'Notice'),
            'tone' => $toneMap[$this->priority] ?? 'teal',
            'createdBy' => $this->created_by_name,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
            'isDemo' => (bool) $this->is_demo,
        ];
    }
}
