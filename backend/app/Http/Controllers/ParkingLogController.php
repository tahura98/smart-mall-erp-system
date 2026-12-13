<?php

namespace App\Http\Controllers;

use App\Http\Requests\CheckoutParkingRequest;
use App\Http\Requests\StoreParkingEntryRequest;
use App\Models\ParkingLog;
use App\Services\AuditLogger;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ParkingLogController extends Controller
{
    public const BASEMENT_CAPACITY = 20;
    /**
     * Display a listing of parking records.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ParkingLog::with('operator');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('vehicle_type')) {
            $query->where('vehicle_type', $request->vehicle_type);
        }

        if ($request->filled('basement_zone')) {
            $query->where('basement_zone', $request->basement_zone);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where(function ($q) use ($search) {
                $q->where('token_no', 'like', "%{$search}%")
                  ->orWhere('vehicle_reg_no', 'like', "%{$search}%");
            });
        }

        $logs = $query->latest('entry_time')->paginate(25);

        return response()->json([
            'success' => true,
            'parking_logs' => $logs,
        ]);
    }

    /**
     * Record vehicle entry and issue parking token.
     */
    public function store(StoreParkingEntryRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $log = ParkingLog::create([
            'token_no' => $validated['token_no'],
            'vehicle_reg_no' => $validated['vehicle_reg_no'],
            'vehicle_type' => $validated['vehicle_type'],
            'basement_zone' => $validated['basement_zone'],
            'entry_time' => !empty($validated['entry_time']) ? Carbon::parse($validated['entry_time']) : Carbon::now(),
            'status' => 'Parked',
            'fee_bdt' => 0.00,
            'operator_user_id' => $request->user()?->id,
        ]);

        AuditLogger::log(
            action: 'PARKING_ENTRY',
            description: "Issued parking token #{$log->token_no} for {$log->vehicle_reg_no} ({$log->vehicle_type}, {$log->basement_zone}).",
            request: $request
        );

        $parkedCount = ParkingLog::where('status', 'Parked')->count();
        if (($parkedCount / self::BASEMENT_CAPACITY) > 0.90) {
            $pct = round(($parkedCount / self::BASEMENT_CAPACITY) * 100);
            NotificationService::notifyRole(
                role: 'super_admin',
                module: 'Parking',
                title: "Basement Parking High Capacity ({$pct}%)",
                message: "Active parked vehicles ({$parkedCount}/" . self::BASEMENT_CAPACITY . ") exceed 90% basement capacity.",
                actionUrl: '/parking'
            );
        }

        return response()->json([
            'success' => true,
            'message' => "Token #{$log->token_no} issued for vehicle {$log->vehicle_reg_no}.",
            'parking_log' => $log,
        ], 201);
    }

    /**
     * Calculate current fee before checkout.
     */
    public function calculateFee(int $id): JsonResponse
    {
        $log = ParkingLog::findOrFail($id);

        if ($log->status === 'Exited') {
            return response()->json([
                'success' => true,
                'status' => 'Already Exited',
                'fee_bdt' => $log->fee_bdt,
                'parking_log' => $log,
            ]);
        }

        $now = Carbon::now();
        $fee = ParkingLog::calculateEstimatedFee($log->vehicle_type, $log->entry_time, $now);
        $durationHours = round($log->entry_time->floatDiffInHours($now), 2);

        return response()->json([
            'success' => true,
            'token_no' => $log->token_no,
            'vehicle_reg_no' => $log->vehicle_reg_no,
            'vehicle_type' => $log->vehicle_type,
            'entry_time' => $log->entry_time->toDateTimeString(),
            'current_time' => $now->toDateTimeString(),
            'duration_hours' => $durationHours,
            'estimated_fee_bdt' => $fee,
        ]);
    }

    /**
     * Process vehicle checkout / exit.
     */
    public function checkout(CheckoutParkingRequest $request, int $id): JsonResponse
    {
        $log = ParkingLog::findOrFail($id);

        if ($log->status !== 'Parked') {
            return response()->json([
                'success' => false,
                'message' => 'Vehicle has already exited or token was marked lost.',
            ], 422);
        }

        $validated = $request->validated();
        $exitTime = !empty($validated['exit_time']) ? Carbon::parse($validated['exit_time']) : Carbon::now();

        if ($exitTime->lt($log->entry_time)) {
            return response()->json([
                'success' => false,
                'message' => 'Exit timestamp cannot be earlier than vehicle entry timestamp.',
                'errors' => ['exit_time' => ['Exit timestamp cannot be earlier than vehicle entry timestamp.']],
            ], 422);
        }

        $fee = ParkingLog::calculateEstimatedFee($log->vehicle_type, $log->entry_time, $exitTime);

        $log->update([
            'exit_time' => $exitTime,
            'fee_bdt' => $fee,
            'status' => 'Exited',
        ]);

        AuditLogger::log(
            action: 'PARKING_CHECKOUT',
            description: "Checked out vehicle {$log->vehicle_reg_no} (Token #{$log->token_no}), collected ৳{$fee}.",
            request: $request
        );

        return response()->json([
            'success' => true,
            'message' => "Vehicle {$log->vehicle_reg_no} checked out. Fee collected: ৳{$fee}",
            'parking_log' => $log,
        ]);
    }

    /**
     * Report lost token with penalty fine.
     */
    public function reportLostToken(int $id): JsonResponse
    {
        $log = ParkingLog::findOrFail($id);

        if ($log->status !== 'Parked') {
            return response()->json([
                'success' => false,
                'message' => 'Lost token penalty can only be applied to currently parked vehicles.',
            ], 422);
        }

        $lostTokenPenalty = 500.00;

        $log->update([
            'exit_time' => Carbon::now(),
            'fee_bdt' => $lostTokenPenalty,
            'status' => 'Lost Token',
        ]);

        AuditLogger::log(
            action: 'PARKING_LOST_TOKEN',
            description: "Marked token #{$log->token_no} ({$log->vehicle_reg_no}) as Lost Token with penalty ৳{$lostTokenPenalty}."
        );

        return response()->json([
            'success' => true,
            'message' => "Token {$log->token_no} marked as Lost. Fine applied: ৳{$lostTokenPenalty}",
            'parking_log' => $log,
        ]);
    }

    /**
     * Live parking overview for dashboard and gate operators.
     */
    public function liveStatus(): JsonResponse
    {
        $parkedCount = ParkingLog::where('status', 'Parked')->count();

        $byType = ParkingLog::where('status', 'Parked')
            ->selectRaw('vehicle_type, count(*) as count')
            ->groupBy('vehicle_type')
            ->pluck('count', 'vehicle_type');

        $byZone = ParkingLog::where('status', 'Parked')
            ->selectRaw('basement_zone, count(*) as count')
            ->groupBy('basement_zone')
            ->pluck('count', 'basement_zone');

        $todayRevenue = ParkingLog::whereDate('exit_time', Carbon::today())
            ->whereIn('status', ['Exited', 'Lost Token'])
            ->sum('fee_bdt');

        return response()->json([
            'success' => true,
            'currently_parked' => $parkedCount,
            'capacity' => self::BASEMENT_CAPACITY,
            'breakdown_by_type' => $byType,
            'breakdown_by_zone' => $byZone,
            'today_revenue_bdt' => round((float) $todayRevenue, 2),
        ]);
    }

    /**
     * Submit daily basement gate shift handover summary and notify Super Admin.
     */
    public function submitShiftReport(Request $request): JsonResponse
    {
        $parkedCount = ParkingLog::where('status', 'Parked')->count();
        $todayRevenue = ParkingLog::whereDate('exit_time', Carbon::today())
            ->whereIn('status', ['Exited', 'Lost Token'])
            ->sum('fee_bdt');

        $notes = trim((string) $request->input('notes', ''));
        $summary = "Gate shift report submitted ({$parkedCount} active parked, today's tariff ৳" . round((float) $todayRevenue, 2) . ")."
            . ($notes !== '' ? " Notes: {$notes}" : '');

        AuditLogger::log(
            action: 'PARKING_SHIFT_REPORT',
            description: $summary,
            request: $request
        );

        NotificationService::notifyRole(
            role: 'super_admin',
            module: 'Parking',
            title: 'Basement Parking Shift Report Logged',
            message: $summary,
            actionUrl: '/parking'
        );

        return response()->json([
            'success' => true,
            'message' => 'Shift handover report submitted to Super Admin.',
        ]);
    }
}
