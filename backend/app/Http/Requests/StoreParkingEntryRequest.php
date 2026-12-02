<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreParkingEntryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $tokenNo = trim((string) $this->input('token_no', ''));
        if ($tokenNo === '') {
            $tokenNo = 'TOC-PRK-' . date('Ymd') . '-' . strtoupper(Str::random(4));
        }

        $this->merge([
            'token_no' => $tokenNo,
            'vehicle_reg_no' => trim((string) $this->input('vehicle_reg_no', '')),
            'basement_zone' => trim((string) $this->input('basement_zone', '')),
        ]);
    }

    public function rules(): array
    {
        return [
            'token_no' => 'required|string|max:100|unique:parking_logs,token_no',
            'vehicle_reg_no' => 'required|string|min:3|max:100',
            'vehicle_type' => 'required|in:Car,Bike,SUV',
            'basement_zone' => 'required|string|max:100',
            'entry_time' => 'nullable|date',
        ];
    }

    public function messages(): array
    {
        return [
            'vehicle_reg_no.min' => 'Vehicle registration plate must be at least 3 characters.',
        ];
    }
}
