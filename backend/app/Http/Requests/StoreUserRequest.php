<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $phone = $this->input('phone');
        if ($phone !== null) {
            $phone = trim((string) $phone);
            if ($phone === '' || $phone === '+8801') {
                $phone = null;
            }
        }

        $tin = $this->input('tin_no');
        if ($tin !== null) {
            $tin = trim((string) $tin);
            if ($tin === '') {
                $tin = null;
            }
        }

        $this->merge([
            'name' => trim((string) $this->input('name', '')),
            'email' => strtolower(trim((string) $this->input('email', ''))),
            'phone' => $phone,
            'tin_no' => $tin,
        ]);
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:191',
            'email' => 'required|email|max:191|unique:users,email',
            'phone' => ['nullable', 'string', 'regex:/^(?:\+8801|01)[3-9]\d{8}$/'],
            'tin_no' => ['nullable', 'string', 'regex:/^\d{12}$/'],
            'role' => 'required|in:super_admin,accounts_officer,parking_operator,tenant',
            'password' => 'required|string|min:6',
            'is_active' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'role.in' => 'Role must be one of: super_admin, accounts_officer, parking_operator, or tenant.',
            'phone.regex' => 'Phone number must be a valid Bangladeshi mobile format (01[3-9]XXXXXXXX or +8801[3-9]XXXXXXXX).',
            'tin_no.regex' => 'e-TIN must be an exact 12-digit numeric code.',
        ];
    }
}
