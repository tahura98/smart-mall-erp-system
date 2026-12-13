<?php

namespace App\Services;

use App\Models\Floor;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Models\ParkingLog;
use App\Models\Unit;
use Carbon\Carbon;

class ReportService
{
    /**
     * Build comprehensive printable Management Reports across Finance, Space Occupancy, and Parking.
     */
    public function getManagementReport(?string $month = null, ?string $fromDate = null, ?string $toDate = null): array
    {
        $month = $month ? trim($month) : null;
        $fromDate = $fromDate ? trim($fromDate) : null;
        $toDate = $toDate ? trim($toDate) : null;

        $rangeStart = null;
        $rangeEnd = null;
        $monthLabel = null;

        if ($month) {
            if (preg_match('/^\d{4}-\d{2}$/', $month)) {
                $dt = Carbon::createFromFormat('Y-m', $month);
                $rangeStart = $dt->copy()->startOfMonth()->startOfDay();
                $rangeEnd = $dt->copy()->endOfMonth()->endOfDay();
                $monthLabel = $dt->format('F Y');
            } else {
                $monthLabel = $month;
                try {
                    $dt = Carbon::parse($month);
                    $rangeStart = $dt->copy()->startOfMonth()->startOfDay();
                    $rangeEnd = $dt->copy()->endOfMonth()->endOfDay();
                } catch (\Throwable $e) {
                    // Fallback to text billing_month match only
                }
            }
        }

        if ($fromDate) {
            $rangeStart = Carbon::parse($fromDate)->startOfDay();
        }
        if ($toDate) {
            $rangeEnd = Carbon::parse($toDate)->endOfDay();
        }

        return [
            'filters' => [
                'month' => $month,
                'month_label' => $monthLabel,
                'from_date' => $fromDate ?? ($rangeStart ? $rangeStart->toDateString() : null),
                'to_date' => $toDate ?? ($rangeEnd ? $rangeEnd->toDateString() : null),
            ],
            'financial_summary' => $this->buildFinancialReport($month, $monthLabel, $rangeStart, $rangeEnd, $fromDate, $toDate),
            'occupancy_registry' => $this->buildOccupancyReport(),
            'maintenance_summary' => $this->buildMaintenanceReport($rangeStart, $rangeEnd),
            'parking_summary' => $this->buildParkingReport($rangeStart, $rangeEnd),
        ];
    }

    protected function buildFinancialReport(?string $month, ?string $monthLabel, ?Carbon $rangeStart, ?Carbon $rangeEnd, ?string $fromDate = null, ?string $toDate = null): array
    {
        $query = Invoice::with(['unit.floor', 'lease'])->latest();

        if ($month) {
            $query->where(function ($q) use ($month, $monthLabel) {
                $q->where('billing_month', $month);
                if ($monthLabel && $monthLabel !== $month) {
                    $q->orWhere('billing_month', $monthLabel);
                }
            });
        }

        if ($fromDate && $toDate && $rangeStart && $rangeEnd) {
            $query->whereBetween('created_at', [$rangeStart, $rangeEnd]);
        } elseif ($fromDate && $rangeStart) {
            $query->where('created_at', '>=', $rangeStart);
        } elseif ($toDate && $rangeEnd) {
            $query->where('created_at', '<=', $rangeEnd);
        }

        $invoices = $query->get();

        $totalBilled = (float) $invoices->sum('total_payable_bdt');
        $totalPaid = (float) $invoices->where('status', 'Paid')->sum('total_payable_bdt');
        $totalUnpaid = (float) $invoices->where('status', 'Unpaid')->sum('total_payable_bdt');
        $totalOverdue = (float) $invoices->where('status', 'Overdue')->sum('total_payable_bdt');
        $totalDue = $totalUnpaid + $totalOverdue;
        $totalVat = (float) $invoices->sum('vat_amount');
        $totalRent = (float) $invoices->sum('rent_amount');
        $totalCam = (float) $invoices->sum('cam_charge');
        $totalElectricity = (float) $invoices->sum('electricity_bill');
        $collectionRate = $totalBilled > 0 ? round(($totalPaid / $totalBilled) * 100, 1) : 0.0;

        return [
            'totals' => [
                'invoice_count' => $invoices->count(),
                'paid_count' => $invoices->where('status', 'Paid')->count(),
                'unpaid_count' => $invoices->where('status', 'Unpaid')->count(),
                'overdue_count' => $invoices->where('status', 'Overdue')->count(),
                'total_billed_bdt' => round($totalBilled, 2),
                'total_collected_bdt' => round($totalPaid, 2),
                'total_due_bdt' => round($totalDue, 2),
                'total_unpaid_bdt' => round($totalUnpaid, 2),
                'total_overdue_bdt' => round($totalOverdue, 2),
                'total_vat_bdt' => round($totalVat, 2),
                'total_rent_bdt' => round($totalRent, 2),
                'total_cam_bdt' => round($totalCam, 2),
                'total_electricity_bdt' => round($totalElectricity, 2),
                'collection_rate_pct' => $collectionRate,
            ],
            'invoices' => $invoices,
        ];
    }

    protected function buildOccupancyReport(): array
    {
        $floors = Floor::with('units')->orderBy('id')->get();
        $units = Unit::with(['floor', 'activeLease'])->orderBy('unit_no')->get();
        $activeLeases = Lease::with(['unit.floor', 'tenant'])
            ->where('status', 'Active')
            ->latest()
            ->get();

        $totalUnits = $units->count();
        $occupiedUnits = $units->where('status', 'Occupied')->count();
        $vacantUnits = $units->where('status', 'Vacant')->count();
        $maintenanceUnits = $units->where('status', 'Maintenance')->count();

        $totalSqft = (float) $units->sum('size_sqft');
        $occupiedSqft = (float) $units->where('status', 'Occupied')->sum('size_sqft');
        $vacantSqft = (float) $units->where('status', 'Vacant')->sum('size_sqft');
        $occupancyRate = $totalUnits > 0 ? round(($occupiedUnits / $totalUnits) * 100, 1) : 0.0;

        $monthlyContractedRent = 0.0;
        $monthlyContractedCam = 0.0;
        foreach ($activeLeases as $lease) {
            if ($lease->unit) {
                $monthlyContractedRent += (float) $lease->unit->base_rent_bdt;
                $monthlyContractedCam += $lease->unit->calculateCamCharge();
            }
        }

        $floorBreakdown = $floors->map(function (Floor $floor) {
            $floorUnits = $floor->units;
            $count = $floorUnits->count();
            $occ = $floorUnits->where('status', 'Occupied')->count();
            return [
                'id' => $floor->id,
                'level_name' => $floor->level_name,
                'zone_type' => $floor->zone_type,
                'block_code' => $floor->block_code,
                'total_units' => $count,
                'occupied_units' => $occ,
                'vacant_units' => $floorUnits->where('status', 'Vacant')->count(),
                'maintenance_units' => $floorUnits->where('status', 'Maintenance')->count(),
                'total_sqft' => round((float) $floorUnits->sum('size_sqft'), 2),
                'occupied_sqft' => round((float) $floorUnits->where('status', 'Occupied')->sum('size_sqft'), 2),
                'occupancy_rate_pct' => $count > 0 ? round(($occ / $count) * 100, 1) : 0.0,
            ];
        })->values();

        return [
            'totals' => [
                'total_floors' => $floors->count(),
                'total_units' => $totalUnits,
                'occupied_units' => $occupiedUnits,
                'vacant_units' => $vacantUnits,
                'maintenance_units' => $maintenanceUnits,
                'occupancy_rate_pct' => $occupancyRate,
                'total_sqft' => round($totalSqft, 2),
                'occupied_sqft' => round($occupiedSqft, 2),
                'vacant_sqft' => round($vacantSqft, 2),
                'active_leases_count' => $activeLeases->count(),
                'total_security_deposits_bdt' => round((float) $activeLeases->sum('security_deposit_bdt'), 2),
                'total_advance_rent_bdt' => round((float) $activeLeases->sum('advance_rent_bdt'), 2),
                'monthly_contracted_rent_bdt' => round($monthlyContractedRent, 2),
                'monthly_contracted_cam_bdt' => round($monthlyContractedCam, 2),
            ],
            'floor_breakdown' => $floorBreakdown,
            'units_list' => $units,
            'active_leases' => $activeLeases,
            'expiring_leases' => $activeLeases->sortBy('end_date')->values(),
        ];
    }

    protected function buildMaintenanceReport(?Carbon $rangeStart, ?Carbon $rangeEnd): array
    {
        $query = MaintenanceTicket::with(['unit.floor', 'tenant'])->latest();

        if ($rangeStart && $rangeEnd) {
            $query->whereBetween('created_at', [$rangeStart, $rangeEnd]);
        } elseif ($rangeStart) {
            $query->where('created_at', '>=', $rangeStart);
        } elseif ($rangeEnd) {
            $query->where('created_at', '<=', $rangeEnd);
        }

        $tickets = $query->get();

        return [
            'totals' => [
                'total_tickets' => $tickets->count(),
                'open_count' => $tickets->where('status', 'Open')->count(),
                'in_progress_count' => $tickets->where('status', 'In Progress')->count(),
                'resolved_count' => $tickets->whereIn('status', ['Resolved', 'Closed'])->count(),
                'urgent_count' => $tickets->where('priority', 'Urgent')->count(),
            ],
            'tickets' => $tickets,
        ];
    }

    protected function buildParkingReport(?Carbon $rangeStart, ?Carbon $rangeEnd): array
    {
        $query = ParkingLog::with('operator')->latest('entry_time');

        if ($rangeStart && $rangeEnd) {
            $query->whereBetween('entry_time', [$rangeStart, $rangeEnd]);
        } elseif ($rangeStart) {
            $query->where('entry_time', '>=', $rangeStart);
        } elseif ($rangeEnd) {
            $query->where('entry_time', '<=', $rangeEnd);
        }

        $logs = $query->get();

        $settled = $logs->whereIn('status', ['Exited', 'Lost Token']);
        $totalRevenue = (float) $settled->sum('fee_bdt');

        $byVehicleType = [];
        foreach (['Car', 'Bike', 'SUV'] as $type) {
            $typeLogs = $logs->where('vehicle_type', $type);
            $byVehicleType[$type] = [
                'count' => $typeLogs->count(),
                'parked_count' => $typeLogs->where('status', 'Parked')->count(),
                'revenue_bdt' => round((float) $typeLogs->whereIn('status', ['Exited', 'Lost Token'])->sum('fee_bdt'), 2),
            ];
        }

        $byZone = $logs->groupBy('basement_zone')->map(function ($zoneLogs, $zoneName) {
            return [
                'zone' => $zoneName,
                'count' => $zoneLogs->count(),
                'parked_count' => $zoneLogs->where('status', 'Parked')->count(),
                'revenue_bdt' => round((float) $zoneLogs->whereIn('status', ['Exited', 'Lost Token'])->sum('fee_bdt'), 2),
            ];
        })->values();

        return [
            'totals' => [
                'total_entries' => $logs->count(),
                'currently_parked' => $logs->where('status', 'Parked')->count(),
                'exited_count' => $logs->where('status', 'Exited')->count(),
                'lost_token_count' => $logs->where('status', 'Lost Token')->count(),
                'total_revenue_bdt' => round($totalRevenue, 2),
            ],
            'by_vehicle_type' => $byVehicleType,
            'by_zone' => $byZone,
            'logs' => $logs,
        ];
    }
}
