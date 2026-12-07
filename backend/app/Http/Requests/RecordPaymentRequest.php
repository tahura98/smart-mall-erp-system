<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RecordPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $method = strtolower(trim((string) $this->input('payment_method', '')));
        $trxRef = trim((string) $this->input('transaction_reference', ''));
        $notes = $this->input('payment_notes');

        $this->merge([
            'payment_method' => $method,
            'transaction_reference' => $trxRef === '' ? null : $trxRef,
            'payment_notes' => $notes !== null && trim((string) $notes) !== '' ? trim((string) $notes) : null,
        ]);
    }

    public function rules(): array
    {
        $requiresReference = in_array($this->input('payment_method'), ['cheque', 'online_banking'], true);

        return [
            'payment_method' => 'required|in:cash,cheque,online_banking',
            'transaction_reference' => [
                Rule::requiredIf($requiresReference),
                'nullable',
                'string',
                'max:191',
            ],
            'payment_proof' => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
            'payment_notes' => 'nullable|string|max:1000',
            'paid_at' => 'nullable|date',
        ];
    }

    public function messages(): array
    {
        return [
            'payment_method.in' => 'Payment method must be cash, cheque, or online_banking.',
            'transaction_reference.required' => 'Transaction reference (Cheque No. & Bank or Txn ID) is required for cheque and online banking settlements.',
            'payment_proof.mimes' => 'Payment proof must be an image (jpg, jpeg, png, webp) or PDF document.',
            'payment_proof.max' => 'Payment proof file size cannot exceed 5MB.',
        ];
    }
}
