<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreLeaseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $agreementNo = trim((string) $this->input('agreement_no', ''));
        if ($agreementNo === '') {
            $agreementNo = 'TOC-LSE-' . date('Y') . '-' . strtoupper(Str::random(5));
        }

        $tenantEmail = $this->input('tenant_email');
        if ($tenantEmail !== null) {
            $tenantEmail = strtolower(trim((string) $tenantEmail));
            if ($tenantEmail === '') {
                $tenantEmail = null;
            }
        }

        $this->merge([
            'agreement_no' => $agreementNo,
            'company_or_shop_name' => trim((string) $this->input('company_or_shop_name', '')),
            'proprietor_name' => trim((string) $this->input('proprietor_name', '')),
            'phone_bd' => trim((string) $this->input('phone_bd', '')),
            'trade_license_no' => trim((string) $this->input('trade_license_no', '')),
            'tin_no' => trim((string) $this->input('tin_no', '')),
            'tenant_email' => $tenantEmail,
        ]);
    }

    public function rules(): array
    {
        return [
            'agreement_no' => 'required|string|max:100|unique:leases,agreement_no',
            'unit_id' => 'required|exists:units,id',
            'tenant_user_id' => 'nullable|exists:users,id',
            'tenant_email' => 'nullable|email|max:191',
            'tenant_password' => 'nullable|string|min:6',
            'company_or_shop_name' => 'required|string|max:191',
            'proprietor_name' => 'required|string|max:191',
            'phone_bd' => ['required', 'string', 'regex:/^(?:\+8801|01)[3-9]\d{8}$/'],
            'trade_license_no' => 'required|string|max:100',
            'tin_no' => ['required', 'string', 'regex:/^\d{12}$/'],
            'security_deposit_bdt' => 'required|numeric|min:0',
            'advance_rent_bdt' => 'required|numeric|min:0',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'status' => 'nullable|in:Active,Terminated,Expired,Draft',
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
