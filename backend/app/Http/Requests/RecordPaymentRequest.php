<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RecordPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'payment_method' => 'required|in:Bank Transfer,bKash Corporate,Cash,Cheque',
            'transaction_reference' => 'nullable|string|max:191',
            'paid_at' => 'nullable|date',
        ];
    }
}
