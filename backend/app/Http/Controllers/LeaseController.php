<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLeaseRequest;
use App\Http\Requests\UpdateLeaseRequest;
use App\Models\Lease;
use App\Services\AuditLogger;
use App\Services\LeaseService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeaseController extends Controller
{
    public function __construct(
        protected LeaseService $leaseService
    ) {}

    /**
     * Display a listing of leases (tenants restricted to their own leases).
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Lease::with(['unit.floor', 'tenant']);

        if ($user && $user->role === 'tenant') {
            $query->where('tenant_user_id', $user->id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('unit_id')) {
            $query->where('unit_id', $request->unit_id);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where(function ($q) use ($search) {
                $q->where('agreement_no', 'like', "%{$search}%")
                  ->orWhere('company_or_shop_name', 'like', "%{$search}%")
                  ->orWhere('proprietor_name', 'like', "%{$search}%")
                  ->orWhere('phone_bd', 'like', "%{$search}%")
                  ->orWhere('tin_no', 'like', "%{$search}%");
            });
        }

        $leases = $query->latest()->paginate(25);

        return response()->json([
            'success' => true,
            'leases' => $leases,
        ]);
    }

    /**
     * Store a newly created commercial lease agreement.
     */
    public function store(StoreLeaseRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $status = $validated['status'] ?? 'Active';

        if ($status === 'Active') {
            $existingActiveLease = Lease::where('unit_id', $validated['unit_id'])
                ->where('status', 'Active')
                ->exists();

            if ($existingActiveLease) {
                return response()->json([
                    'success' => false,
                    'message' => 'The selected unit already has an active lease agreement. Please terminate the existing lease before creating a new one.',
                ], 422);
            }
        }

        $result = $this->leaseService->createLease($validated);
        $lease = $result['lease'];

        AuditLogger::log(
            action: 'LEASE_CREATED',
            description: "Executed commercial lease {$lease->agreement_no} for {$lease->company_or_shop_name} (Unit ID {$lease->unit_id}).",
            request: $request
        );

        if ($lease->tenant_user_id) {
            NotificationService::notifyUser(
                userId: (int) $lease->tenant_user_id,
                module: 'Leases',
                title: "Lease Agreement Activated ({$lease->agreement_no})",
                message: "Your commercial lease for {$lease->company_or_shop_name} (Unit " . ($lease->unit?->unit_no ?? 'Assigned') . ") is now active.",
                actionUrl: '/unit',
                role: 'tenant'
            );
        }

        NotificationService::notifyRole(
            role: 'accounts_officer',
            module: 'Leases',
            title: "New Commercial Lease ({$lease->agreement_no})",
            message: "Executed lease for {$lease->company_or_shop_name} (Unit " . ($lease->unit?->unit_no ?? $lease->unit_id) . "). Billing schedule initialized.",
            actionUrl: '/leases'
        );

        return response()->json([
            'success' => true,
            'message' => "Lease agreement {$lease->agreement_no} executed successfully. Tenant portal credentials generated.",
            'lease' => $lease,
            'credentials' => $result['credentials'],
        ], 201);
    }

    /**
     * Display the specified lease agreement with IDOR protection for tenants.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $lease = Lease::with(['unit.floor', 'tenant', 'invoices' => function ($q) {
            $q->latest();
        }])->findOrFail($id);

        if ($user && $user->role === 'tenant' && (int) $lease->tenant_user_id !== (int) $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden. Unauthorized access to another tenant\'s commercial lease agreement.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'lease' => $lease,
        ]);
    }

    /**
     * Update the specified lease agreement.
     */
    public function update(UpdateLeaseRequest $request, int $id): JsonResponse
    {
        $lease = Lease::findOrFail($id);
        $validated = $request->validated();

        if ($validated['status'] === 'Active') {
            $conflict = Lease::where('unit_id', $validated['unit_id'])
                ->where('status', 'Active')
                ->where('id', '!=', $lease->id)
                ->exists();

            if ($conflict) {
                return response()->json([
                    'success' => false,
                    'message' => 'Target unit already has another active lease agreement.',
                ], 422);
            }
        }

        $updatedLease = $this->leaseService->updateLease($lease, $validated);

        AuditLogger::log(
            action: 'LEASE_UPDATED',
            description: "Updated lease agreement {$updatedLease->agreement_no} ({$updatedLease->company_or_shop_name}).",
            request: $request
        );

        if ($updatedLease->tenant_user_id) {
            NotificationService::notifyUser(
                userId: (int) $updatedLease->tenant_user_id,
                module: 'Leases',
                title: "Lease Agreement Updated ({$updatedLease->agreement_no})",
                message: "Terms or renewal dates for {$updatedLease->company_or_shop_name} (status: {$updatedLease->status}) have been updated.",
                actionUrl: '/unit',
                role: 'tenant'
            );
        }

        NotificationService::notifyRole(
            role: 'accounts_officer',
            module: 'Leases',
            title: "Lease Updated ({$updatedLease->agreement_no})",
            message: "Lease agreement for {$updatedLease->company_or_shop_name} updated (Status: {$updatedLease->status}).",
            actionUrl: '/leases'
        );

        return response()->json([
            'success' => true,
            'message' => "Lease agreement {$updatedLease->agreement_no} updated successfully.",
            'lease' => $updatedLease,
        ]);
    }

    /**
     * Terminate an active lease and free the unit.
     */
    public function terminate(int $id): JsonResponse
    {
        $lease = Lease::findOrFail($id);
        $terminated = $this->leaseService->terminateLease($lease);

        AuditLogger::log(
            action: 'LEASE_TERMINATED',
            description: "Terminated lease agreement {$terminated->agreement_no} ({$terminated->company_or_shop_name})."
        );

        return response()->json([
            'success' => true,
            'message' => "Lease {$terminated->agreement_no} terminated. Unit is now marked Vacant.",
            'lease' => $terminated,
        ]);
    }
}
