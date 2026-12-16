<?php

namespace App\Http\Requests;

use App\Support\WoxsenHostels;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreComplaintRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $categorySlugs = array_column(WoxsenHostels::CATEGORIES, 'slug');

        return [
            'title' => ['required', 'string', 'min:6', 'max:180'],
            'description' => ['required', 'string', 'min:10', 'max:3000'],
            'category' => ['required', 'string', Rule::in($categorySlugs)],
            'priority' => ['required', 'string', Rule::in(['low', 'medium', 'high', 'emergency'])],
            'hostelBlock' => ['required', 'string', Rule::in(WoxsenHostels::allHostels())],
            'roomNumber' => ['required', 'string', 'max:64'],
            'floor' => ['nullable', 'string', 'max:64'],
            'preferredSlot' => ['nullable', 'string', 'max:80'],
            'photos' => ['nullable', 'array', 'max:3'],
            'photos.*' => ['image', 'mimes:jpeg,jpg,png,webp,gif', 'max:5120'],
            'attachments' => ['nullable', 'array', 'max:3'],
        ];
    }
}
