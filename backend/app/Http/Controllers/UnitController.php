<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUnitRequest;
use App\Http\Requests\UpdateUnitRequest;
use App\Models\Lease;
use App\Models\Unit;
use App\Services\AuditLogger;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UnitController extends Controller
{
    /**
     * Display a listing of units with filters and financial calculations.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Unit::with(['floor', 'activeLease']);

        if ($request->filled('floor_id')) {
            $query->where('floor_id', $request->floor_id);
        }

        if ($request->filled('unit_type')) {
            $query->where('unit_type', $request->unit_type);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where('unit_no', 'like', "%{$search}%");
        }

        $units = $query->latest()->paginate(25);

        $units->getCollection()->transform(function ($unit) {
            $unit->calculated_cam_bdt = $unit->calculateCamCharge();
            $unit->estimated_monthly_total_bdt = $unit->calculateMonthlyTotalBdt();
            return $unit;
        });

        return response()->json([
            'success' => true,
            'units' => $units,
        ]);
    }

    /**
     * Store a newly created unit.
     */
    public function store(StoreUnitRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $unit = Unit::create([
            'unit_no' => $validated['unit_no'],
            'floor_id' => $validated['floor_id'],
            'unit_type' => $validated['unit_type'],
            'size_sqft' => $validated['size_sqft'],
            'base_rent_bdt' => $validated['base_rent_bdt'],
            'cam_rate_per_sqft' => $validated['cam_rate_per_sqft'] ?? 15.00,
            'status' => $validated['status'] ?? 'Vacant',
        ]);

        $unit->load('floor');
        $unit->calculated_cam_bdt = $unit->calculateCamCharge();
        $unit->estimated_monthly_total_bdt = $unit->calculateMonthlyTotalBdt();

        AuditLogger::log(
            action: 'UNIT_CREATED',
            description: "Registered commercial unit '{$unit->unit_no}' ({$unit->unit_type}, {$unit->size_sqft} Sq. Ft.).",
            request: $request
        );

        return response()->json([
            'success' => true,
            'message' => "Unit '{$unit->unit_no}' registered successfully.",
            'unit' => $unit,
        ], 201);
    }

    /**
     * Display the specified unit.
     */
    public function show(int $id): JsonResponse
    {
        $unit = Unit::with(['floor', 'activeLease.tenant', 'invoices' => function ($q) {
            $q->latest()->limit(10);
        }, 'maintenanceTickets' => function ($q) {
            $q->latest()->limit(5);
        }])->findOrFail($id);

        $unit->calculated_cam_bdt = $unit->calculateCamCharge();
        $unit->estimated_monthly_total_bdt = $unit->calculateMonthlyTotalBdt();

        return response()->json([
            'success' => true,
            'unit' => $unit,
        ]);
    }

    /**
     * Update the specified unit in storage.
     */
    public function update(UpdateUnitRequest $request, int $id): JsonResponse
    {
        $unit = Unit::findOrFail($id);
        $oldStatus = $unit->status;
        $unit->update($request->validated());
        $unit->load('floor');
        $unit->calculated_cam_bdt = $unit->calculateCamCharge();
        $unit->estimated_monthly_total_bdt = $unit->calculateMonthlyTotalBdt();

        AuditLogger::log(
            action: 'UNIT_UPDATED',
            description: "Updated commercial unit '{$unit->unit_no}' specification or status.",
            request: $request
        );

        if ($oldStatus !== $unit->status) {
            NotificationService::notifyRoles(
                roles: ['super_admin', 'accounts_officer'],
                module: 'Units',
                title: "Unit {$unit->unit_no} Marked {$unit->status}",
                message: "Occupancy status of Unit {$unit->unit_no} changed from {$oldStatus} to {$unit->status}.",
                actionUrl: '/directory'
            );
        }

        return response()->json([
            'success' => true,
            'message' => "Unit '{$unit->unit_no}' updated successfully.",
            'unit' => $unit,
        ]);
    }

    /**
     * Remove the specified unit (blocked if any active lease exists).
     */
    public function destroy(int $id): JsonResponse
    {
        $unit = Unit::findOrFail($id);

        $activeLease = Lease::where('unit_id', $unit->id)
            ->where('status', 'Active')
            ->first();

        if ($activeLease) {
            return response()->json([
                'success' => false,
                'message' => "Cannot delete unit '{$unit->unit_no}' because it has an active lease agreement ({$activeLease->agreement_no}). Please terminate the lease first.",
            ], 422);
        }

        $unitNo = $unit->unit_no;

        $unit->delete();

        AuditLogger::log(
            action: 'UNIT_DELETED',
            description: "Deleted commercial unit '{$unitNo}'."
        );

        return response()->json([
            'success' => true,
            'message' => "Unit '{$unitNo}' deleted successfully.",
        ]);
    }
}
