<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUnitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'unit_no' => trim((string) $this->input('unit_no', '')),
        ]);
    }

    public function rules(): array
    {
        $unitId = $this->route('id');

        return [
            'unit_no' => [
                'required',
                'string',
                'max:50',
                Rule::unique('units', 'unit_no')->ignore($unitId),
            ],
            'floor_id' => 'required|exists:floors,id',
            'unit_type' => 'required|in:Retail Shop,Office Suite,Kiosk',
            'size_sqft' => 'required|numeric|min:1',
            'base_rent_bdt' => 'required|numeric|min:0',
            'cam_rate_per_sqft' => 'required|numeric|min:0',
            'status' => 'required|in:Vacant,Occupied,Maintenance',
        ];
    }

    public function messages(): array
    {
        return [
            'size_sqft.min' => 'Unit size must be at least 1 Sq. Ft.',
            'base_rent_bdt.min' => 'Base monthly rent cannot be negative.',
            'cam_rate_per_sqft.min' => 'CAM rate cannot be negative.',
        ];
    }
}
