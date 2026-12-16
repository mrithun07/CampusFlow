<?php

namespace App\Http\Requests;

use App\Support\WoxsenHostels;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'min:2', 'max:120'],
            'gender' => ['sometimes', Rule::in(['boys', 'girls'])],
            'hostelBlock' => ['sometimes', 'string', Rule::in(WoxsenHostels::allHostels())],
            'roomNumber' => ['sometimes', 'nullable', 'string', 'max:64'],
            'floor' => ['sometimes', 'nullable', 'string', 'max:64'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:48'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $user = $this->user();
            $gender = $this->input('gender', $user?->gender);
            $block = $this->input('hostelBlock', $user?->hostel_block);

            if ($user?->role === 'student' && $gender && $block && ! WoxsenHostels::matchesGender($gender, $block)) {
                $validator->errors()->add(
                    'hostelBlock',
                    'Hostel block must match your selected Boys/Girls hostel category.'
                );
            }
        });
    }
}
