<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Unit;

class BillingService
{
    /**
     * Calculate itemized charges and create a monthly commercial invoice.
     */
    public function createInvoice(array $validated): Invoice
    {
        $unit = Unit::with('activeLease')->findOrFail($validated['unit_id']);

        $rentAmount = isset($validated['rent_amount'])
            ? (float) $validated['rent_amount']
            : (float) $unit->base_rent_bdt;

        $camCharge = isset($validated['cam_charge'])
            ? (float) $validated['cam_charge']
            : $unit->calculateCamCharge();

        $leaseId = $validated['lease_id'] ?? ($unit->activeLease ? $unit->activeLease->id : null);

        $prevMeter = (float) $validated['prev_meter_unit'];
        $currMeter = (float) $validated['curr_meter_unit'];
        $unitRate = isset($validated['unit_rate']) ? (float) $validated['unit_rate'] : 12.50;

        $electricityBill = round(($currMeter - $prevMeter) * $unitRate, 2);
        $vatPct = isset($validated['vat_percentage']) ? (float) $validated['vat_percentage'] : 5.00;
        $subtotal = $rentAmount + $camCharge + $electricityBill;
        $vatAmount = round($subtotal * ($vatPct / 100), 2);
        $totalPayable = round($subtotal + $vatAmount, 2);

        $invoice = Invoice::create([
            'invoice_no' => $validated['invoice_no'],
            'unit_id' => $unit->id,
            'lease_id' => $leaseId,
            'billing_month' => $validated['billing_month'],
            'rent_amount' => $rentAmount,
            'cam_charge' => $camCharge,
            'prev_meter_unit' => $prevMeter,
            'curr_meter_unit' => $currMeter,
            'unit_rate' => $unitRate,
            'electricity_bill' => $electricityBill,
            'vat_percentage' => $vatPct,
            'vat_amount' => $vatAmount,
            'total_payable_bdt' => $totalPayable,
            'status' => $validated['status'] ?? 'Unpaid',
        ]);

        return $invoice->load(['unit.floor', 'lease.tenant']);
    }
}
