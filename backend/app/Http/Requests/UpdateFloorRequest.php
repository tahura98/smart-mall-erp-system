<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFloorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $blockCode = trim((string) $this->input('block_code', ''));
        $this->merge([
            'level_name' => trim((string) $this->input('level_name', '')),
            'block_code' => $blockCode !== '' ? $blockCode : 'Main',
        ]);
    }

    public function rules(): array
    {
        $floorId = $this->route('id');

        return [
            'level_name' => 'required|string|max:100',
            'zone_type' => 'required|in:Shopping Mall,Food Court,Corporate Office,Basement Parking,Rooftop Lounge',
            'block_code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('floors')->where(function ($query) use ($floorId) {
                    return $query->where('level_name', $this->input('level_name'))
                                 ->where('block_code', $this->input('block_code'))
                                 ->where('id', '!=', $floorId);
                }),
            ],
            'description' => 'nullable|string',
        ];
    }
}
