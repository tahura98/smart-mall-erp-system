<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $invoiceNo = trim((string) $this->input('invoice_no', ''));
        if ($invoiceNo === '') {
            $invoiceNo = 'TOC-INV-' . date('Ym') . '-' . strtoupper(Str::random(5));
        }

        $this->merge([
            'invoice_no' => $invoiceNo,
            'billing_month' => trim((string) $this->input('billing_month', '')),
        ]);
    }

    public function rules(): array
    {
        return [
            'invoice_no' => 'required|string|max:100|unique:invoices,invoice_no',
            'unit_id' => 'required|exists:units,id',
            'lease_id' => 'nullable|exists:leases,id',
            'billing_month' => 'required|string|max:50',
            'rent_amount' => 'nullable|numeric|min:0',
            'cam_charge' => 'nullable|numeric|min:0',
            'prev_meter_unit' => 'required|numeric|min:0',
            'curr_meter_unit' => 'required|numeric|min:0|gte:prev_meter_unit',
            'unit_rate' => 'nullable|numeric|min:0',
            'vat_percentage' => 'nullable|numeric|min:0|max:100',
            'status' => 'nullable|in:Unpaid,Paid,Overdue',
        ];
    }

    public function messages(): array
    {
        return [
            'prev_meter_unit.min' => 'Previous meter reading cannot be negative.',
            'curr_meter_unit.min' => 'Current meter reading cannot be negative.',
            'curr_meter_unit.gte' => 'Current meter reading must be greater than or equal to previous meter reading.',
            'rent_amount.min' => 'Rent amount cannot be negative.',
            'cam_charge.min' => 'CAM charge cannot be negative.',
            'unit_rate.min' => 'Electricity unit rate cannot be negative.',
            'vat_percentage.min' => 'VAT percentage cannot be negative.',
        ];
    }
}
