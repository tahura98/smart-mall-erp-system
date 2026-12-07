<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TenantPayInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $notes = $this->input('payment_notes');

        $this->merge([
            'provider_name' => trim((string) $this->input('provider_name', '')),
            'transaction_reference' => trim((string) $this->input('transaction_reference', '')),
            'payment_notes' => $notes !== null && trim((string) $notes) !== '' ? trim((string) $notes) : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'provider_name' => 'required|string|min:2|max:100',
            'transaction_reference' => 'required|string|min:4|max:191',
            'payment_proof' => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
            'payment_notes' => 'nullable|string|max:1000',
        ];
    }

    public function messages(): array
    {
        return [
            'provider_name.required' => 'Please select or enter your Bank / MFS Provider name (e.g. bKash, Nagad, Prime Bank).',
            'transaction_reference.required' => 'Online Transaction ID / Bank Reference is required.',
            'transaction_reference.min' => 'Transaction ID / Bank Reference must be at least 4 characters.',
            'payment_proof.mimes' => 'Screenshot or receipt proof must be jpg, jpeg, png, webp, or pdf.',
            'payment_proof.max' => 'Proof screenshot size cannot exceed 5MB.',
        ];
    }
}
