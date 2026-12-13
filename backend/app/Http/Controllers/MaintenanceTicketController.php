<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMaintenanceTicketRequest;
use App\Http\Requests\UpdateTicketStatusRequest;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Services\AuditLogger;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MaintenanceTicketController extends Controller
{
    /**
     * Display a listing of maintenance tickets (tenants see only their own tickets).
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = MaintenanceTicket::with(['unit.floor', 'tenant']);

        if ($user && $user->role === 'tenant') {
            $query->where('tenant_user_id', $user->id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->priority);
        }

        if ($request->filled('issue_category')) {
            $query->where('issue_category', $request->issue_category);
        }

        if ($request->filled('unit_id')) {
            $query->where('unit_id', $request->unit_id);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where(function ($q) use ($search) {
                $q->where('ticket_no', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $tickets = $query->latest()->paginate(25);

        return response()->json([
            'success' => true,
            'tickets' => $tickets,
        ]);
    }

    /**
     * Store a newly created maintenance ticket (tenants restricted to their own leased unit).
     */
    public function store(StoreMaintenanceTicketRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        if ($user && $user->role === 'tenant' && !empty($validated['unit_id'])) {
            $ownsUnit = Lease::where('tenant_user_id', $user->id)
                ->where('unit_id', $validated['unit_id'])
                ->exists();

            if (!$ownsUnit) {
                return response()->json([
                    'success' => false,
                    'message' => 'Forbidden. You can only log maintenance requests for your own leased unit.',
                ], 403);
            }
        }

        $ticket = MaintenanceTicket::create([
            'ticket_no' => $validated['ticket_no'],
            'unit_id' => $validated['unit_id'] ?? null,
            'tenant_user_id' => $user?->id,
            'issue_category' => $validated['issue_category'],
            'description' => $validated['description'],
            'priority' => $validated['priority'] ?? 'Medium',
            'status' => 'Open',
        ]);

        $ticket->load(['unit.floor', 'tenant']);

        AuditLogger::log(
            action: 'TICKET_CREATED',
            description: "Logged maintenance ticket {$ticket->ticket_no} ({$ticket->issue_category}, Priority: {$ticket->priority}).",
            actor: $user,
            request: $request
        );

        if ($user && $user->role === 'tenant') {
            NotificationService::notifyRole(
                role: 'super_admin',
                module: 'Maintenance',
                title: "New Tenant Ticket ({$ticket->ticket_no})",
                message: ($user->name ?? 'Tenant') . " logged {$ticket->issue_category} request ({$ticket->priority} priority)" . ($ticket->unit ? " for Unit {$ticket->unit->unit_no}" : '') . '.',
                actionUrl: '/maintenance'
            );
        }

        return response()->json([
            'success' => true,
            'message' => "Ticket {$ticket->ticket_no} submitted successfully.",
            'ticket' => $ticket,
        ], 201);
    }

    /**
     * Display the specified ticket with IDOR protection for tenants.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $ticket = MaintenanceTicket::with(['unit.floor', 'tenant'])->findOrFail($id);

        if ($user && $user->role === 'tenant' && (int) $ticket->tenant_user_id !== (int) $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden. Unauthorized access to another tenant\'s maintenance ticket.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'ticket' => $ticket,
        ]);
    }

    /**
     * Update maintenance ticket status and resolution notes.
     */
    public function updateStatus(UpdateTicketStatusRequest $request, int $id): JsonResponse
    {
        $ticket = MaintenanceTicket::findOrFail($id);
        $oldStatus = $ticket->status;
        $validated = $request->validated();

        $updates = [
            'status' => $validated['status'],
            'resolution_notes' => $validated['resolution_notes'] ?? $ticket->resolution_notes,
        ];

        if (in_array($validated['status'], ['Resolved', 'Closed'], true) && !$ticket->resolved_at) {
            $updates['resolved_at'] = Carbon::now();
        }

        $ticket->update($updates);
        $ticket->load(['unit.floor', 'tenant']);

        AuditLogger::log(
            action: 'TICKET_STATUS_CHANGED',
            description: "Ticket {$ticket->ticket_no} status changed from '{$oldStatus}' to '{$ticket->status}'.",
            request: $request
        );

        if ($ticket->tenant_user_id) {
            NotificationService::notifyUser(
                userId: (int) $ticket->tenant_user_id,
                module: 'Maintenance',
                title: "Ticket {$ticket->ticket_no} {$ticket->status}",
                message: "Your {$ticket->issue_category} maintenance request status changed from {$oldStatus} to {$ticket->status}.",
                actionUrl: '/tickets',
                role: 'tenant'
            );
        }

        return response()->json([
            'success' => true,
            'message' => "Ticket {$ticket->ticket_no} updated to status '{$ticket->status}'.",
            'ticket' => $ticket,
        ]);
    }

    /**
     * Delete a maintenance ticket.
     */
    public function destroy(int $id): JsonResponse
    {
        $ticket = MaintenanceTicket::findOrFail($id);
        $ticketNo = $ticket->ticket_no;

        $ticket->delete();

        AuditLogger::log(
            action: 'TICKET_DELETED',
            description: "Deleted maintenance ticket {$ticketNo}."
        );

        return response()->json([
            'success' => true,
            'message' => "Ticket {$ticketNo} deleted successfully.",
        ]);
    }
}
