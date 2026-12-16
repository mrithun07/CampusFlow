<?php

namespace App\Http\Requests;

use App\Support\WoxsenHostels;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAnnouncementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:4', 'max:180'],
            'description' => ['required', 'string', 'min:10', 'max:3000'],
            'date' => ['nullable', 'date'],
            'priority' => ['required', 'string', Rule::in(['low', 'medium', 'high', 'emergency'])],
            'targetScope' => ['required', 'string', Rule::in(['all', 'boys', 'girls', 'specific'])],
            'targetBlocks' => ['nullable', 'array'],
            'targetBlocks.*' => ['string', Rule::in(WoxsenHostels::allHostels())],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if ($this->input('targetScope') === 'specific' && count($this->input('targetBlocks', [])) === 0) {
                $validator->errors()->add(
                    'targetBlocks',
                    'Please select at least one Woxsen hostel block for targeted announcements.'
                );
            }
        });
    }
}
