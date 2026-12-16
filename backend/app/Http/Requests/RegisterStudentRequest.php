<?php

namespace App\Http\Requests;

use App\Support\WoxsenHostels;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $validHostels = WoxsenHostels::allHostels();

        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email', 'max:180', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'min:4', 'max:120'],
            'gender' => ['required', Rule::in(['boys', 'girls'])],
            'hostelBlock' => ['required', 'string', Rule::in($validHostels)],
            'roomNumber' => ['nullable', 'string', 'max:64'],
            'floor' => ['nullable', 'string', 'max:64'],
            'phone' => ['nullable', 'string', 'max:48'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if (! WoxsenHostels::matchesGender($this->input('gender'), $this->input('hostelBlock'))) {
                $validator->errors()->add(
                    'hostelBlock',
                    'Selected hostel block does not belong to the chosen gender hostel group.'
                );
            }
        });
    }
}
