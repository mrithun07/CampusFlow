<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HostelBlockResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->slug,
            'numericId' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'gender' => $this->gender,
            'deskLabel' => $this->desk_label,
            'isActive' => (bool) $this->is_active,
            'openComplaintsCount' => $this->when(
                isset($this->open_complaints_count),
                fn () => (int) $this->open_complaints_count
            ),
            'rooms' => HostelRoomResource::collection($this->whenLoaded('rooms')),
        ];
    }
}
