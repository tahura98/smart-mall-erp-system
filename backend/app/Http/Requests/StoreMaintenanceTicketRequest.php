<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreMaintenanceTicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $ticketNo = trim((string) $this->input('ticket_no', ''));
        if ($ticketNo === '') {
            $ticketNo = 'TOC-TKT-' . date('Ym') . '-' . strtoupper(Str::random(4));
        }

        $unitId = $this->input('unit_id');
        if ($unitId === '' || $unitId === null) {
            $unitId = null;
        }

        $this->merge([
            'ticket_no' => $ticketNo,
            'unit_id' => $unitId,
            'description' => trim((string) $this->input('description', '')),
        ]);
    }

    public function rules(): array
    {
        return [
            'ticket_no' => 'required|string|max:100|unique:maintenance_tickets,ticket_no',
            'unit_id' => 'nullable|exists:units,id',
            'issue_category' => 'required|in:Central AC,Electrical,Plumbing,Elevator,Security',
            'description' => 'required|string|min:5',
            'priority' => 'nullable|in:Low,Medium,High,Urgent',
        ];
    }
}
