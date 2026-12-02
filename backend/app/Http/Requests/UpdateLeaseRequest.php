<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLeaseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'agreement_no' => trim((string) $this->input('agreement_no', '')),
            'company_or_shop_name' => trim((string) $this->input('company_or_shop_name', '')),
            'proprietor_name' => trim((string) $this->input('proprietor_name', '')),
            'phone_bd' => trim((string) $this->input('phone_bd', '')),
            'trade_license_no' => trim((string) $this->input('trade_license_no', '')),
            'tin_no' => trim((string) $this->input('tin_no', '')),
        ]);
    }

    public function rules(): array
    {
        $leaseId = $this->route('id');

        return [
            'agreement_no' => [
                'required',
                'string',
                'max:100',
                Rule::unique('leases', 'agreement_no')->ignore($leaseId),
            ],
            'unit_id' => 'required|exists:units,id',
            'tenant_user_id' => 'nullable|exists:users,id',
            'company_or_shop_name' => 'required|string|max:191',
            'proprietor_name' => 'required|string|max:191',
            'phone_bd' => ['required', 'string', 'regex:/^(?:\+8801|01)[3-9]\d{8}$/'],
            'trade_license_no' => 'required|string|max:100',
            'tin_no' => ['required', 'string', 'regex:/^\d{12}$/'],
            'security_deposit_bdt' => 'required|numeric|min:0',
            'advance_rent_bdt' => 'required|numeric|min:0',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'status' => 'required|in:Active,Terminated,Expired,Draft',
        ];
    }

    public function messages(): array
    {
        return [
            'tin_no.regex' => 'e-TIN must be an exact 12-digit numeric code (e.g. 123456789012).',
            'phone_bd.regex' => 'Phone number must be a valid Bangladeshi mobile number (01[3-9]XXXXXXXX or +8801[3-9]XXXXXXXX).',
            'security_deposit_bdt.min' => 'Security deposit cannot be negative.',
            'advance_rent_bdt.min' => 'Advance rent cannot be negative.',
            'end_date.after' => 'Expiration date must be after the commencement date.',
        ];
    }
}
