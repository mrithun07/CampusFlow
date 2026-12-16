<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) ($this->code ?: $this->id),
            'numericId' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'gender' => $this->gender,
            'department' => $this->department,
            'hostelBlock' => $this->hostel_block,
            'blockCode' => $this->hostel_block,
            'roomNumber' => $this->room_number,
            'floor' => $this->floor,
            'phone' => $this->phone,
            'initials' => $this->initials,
            'isDemo' => (bool) $this->is_demo,
        ];
    }
}
