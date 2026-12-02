<?php

namespace App\Http\Controllers;

use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __construct(
        protected ReportService $reportService
    ) {}

    /**
     * Unified Management Reports Endpoint (Financial, Occupancy & Active Leases, Parking Revenue).
     * Restricted to super_admin and accounts_officer.
     */
    public function summary(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'month' => 'nullable|string|max:50',
            'from_date' => 'nullable|date',
            'to_date' => 'nullable|date|after_or_equal:from_date',
        ]);

        $report = $this->reportService->getManagementReport(
            $validated['month'] ?? null,
            $validated['from_date'] ?? null,
            $validated['to_date'] ?? null
        );

        return response()->json([
            'success' => true,
            'generated_at' => now()->toIso8601String(),
            'report' => $report,
        ]);
    }
}
