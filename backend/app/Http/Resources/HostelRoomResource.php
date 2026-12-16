<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HostelRoomResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'hostelBlockId' => $this->hostel_block_id,
            'roomNumber' => $this->room_number,
            'floor' => $this->floor,
            'roomType' => $this->room_type,
            'isActive' => (bool) $this->is_active,
        ];
    }
}
