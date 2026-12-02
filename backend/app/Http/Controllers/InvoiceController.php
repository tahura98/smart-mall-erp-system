<?php

namespace App\Http\Controllers;

use App\Http\Requests\RecordPaymentRequest;
use App\Http\Requests\StoreInvoiceRequest;
use App\Models\Invoice;
use App\Services\BillingService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    public function __construct(
        protected BillingService $billingService
    ) {}

    /**
     * Display a listing of invoices with summaries (tenants isolated to their own invoices).
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Invoice::with(['unit.floor', 'lease.tenant']);

        if ($user && $user->role === 'tenant') {
            $query->whereHas('lease', function ($q) use ($user) {
                $q->where('tenant_user_id', $user->id);
            });
        }

        if ($request->filled('billing_month')) {
            $query->where('billing_month', $request->billing_month);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('unit_id')) {
            $query->where('unit_id', $request->unit_id);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where('invoice_no', 'like', "%{$search}%");
        }

        $summaryQuery = clone $query;
        $totalBilled = (clone $summaryQuery)->sum('total_payable_bdt');
        $totalCollected = (clone $summaryQuery)->where('status', 'Paid')->sum('total_payable_bdt');
        $totalUnpaid = (clone $summaryQuery)->where('status', 'Unpaid')->sum('total_payable_bdt');
        $totalOverdue = (clone $summaryQuery)->where('status', 'Overdue')->sum('total_payable_bdt');

        $invoices = $query->latest()->paginate(25);

        return response()->json([
            'success' => true,
            'summary' => [
                'total_billed_bdt' => round((float) $totalBilled, 2),
                'total_collected_bdt' => round((float) $totalCollected, 2),
                'total_unpaid_bdt' => round((float) $totalUnpaid, 2),
                'total_overdue_bdt' => round((float) $totalOverdue, 2),
            ],
            'invoices' => $invoices,
        ]);
    }

    /**
     * Store a newly generated commercial monthly invoice.
     */
    public function store(StoreInvoiceRequest $request): JsonResponse
    {
        $invoice = $this->billingService->createInvoice($request->validated());

        return response()->json([
            'success' => true,
            'message' => "Invoice {$invoice->invoice_no} generated successfully.",
            'invoice' => $invoice,
        ], 201);
    }

    /**
     * Display the specified invoice with IDOR protection for tenants.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $invoice = Invoice::with(['unit.floor', 'lease.tenant'])->findOrFail($id);

        if ($user && $user->role === 'tenant') {
            $ownsInvoice = $invoice->lease && (int) $invoice->lease->tenant_user_id === (int) $user->id;
            if (!$ownsInvoice) {
                return response()->json([
                    'success' => false,
                    'message' => 'Forbidden. Unauthorized access to another tenant\'s invoice.',
                ], 403);
            }
        }

        return response()->json([
            'success' => true,
            'invoice' => $invoice,
        ]);
    }

    /**
     * Record payment for an invoice.
     */
    public function recordPayment(RecordPaymentRequest $request, int $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        $validated = $request->validated();

        $invoice->update([
            'payment_method' => $validated['payment_method'],
            'transaction_reference' => $validated['transaction_reference'] ?? null,
            'status' => 'Paid',
            'paid_at' => !empty($validated['paid_at']) ? Carbon::parse($validated['paid_at']) : Carbon::now(),
        ]);

        $invoice->load(['unit.floor', 'lease.tenant']);

        return response()->json([
            'success' => true,
            'message' => "Payment of ৳{$invoice->total_payable_bdt} recorded via {$invoice->payment_method}.",
            'invoice' => $invoice,
        ]);
    }

    /**
     * Mark invoice as Overdue.
     */
    public function markOverdue(int $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);

        if ($invoice->status === 'Paid') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot mark a paid invoice as overdue.',
            ], 422);
        }

        $invoice->update(['status' => 'Overdue']);

        return response()->json([
            'success' => true,
            'message' => "Invoice {$invoice->invoice_no} has been marked Overdue.",
            'invoice' => $invoice,
        ]);
    }

    /**
     * Delete an invoice.
     */
    public function destroy(int $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);

        if ($invoice->status === 'Paid') {
            return response()->json([
                'success' => false,
                'message' => 'Paid invoices cannot be deleted for accounting audit compliance.',
            ], 422);
        }

        $invoice->delete();

        return response()->json([
            'success' => true,
            'message' => "Invoice {$invoice->invoice_no} deleted successfully.",
        ]);
    }
}
