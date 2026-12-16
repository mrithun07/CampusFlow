<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'identifier' => ['required', 'string', 'max:180'],
            'password' => ['required', 'string', 'min:4'],
            'role' => ['nullable', 'string', Rule::in(['student', 'warden', 'staff', 'admin'])],
        ];
    }
}
