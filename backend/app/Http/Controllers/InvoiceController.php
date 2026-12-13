<?php

namespace App\Http\Controllers;

use App\Http\Requests\RecordPaymentRequest;
use App\Http\Requests\StoreInvoiceRequest;
use App\Http\Requests\TenantPayInvoiceRequest;
use App\Models\Invoice;
use App\Services\AuditLogger;
use App\Services\BillingService;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class InvoiceController extends Controller
{
    public function __construct(
        protected BillingService $billingService
    ) {}

    /**
     * Display a listing of invoices with reconciliation summaries (tenants isolated to their own invoices).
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

        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->payment_method);
        }

        if ($request->filled('unit_id')) {
            $query->where('unit_id', $request->unit_id);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where(function ($q) use ($search) {
                $q->where('invoice_no', 'like', "%{$search}%")
                  ->orWhere('transaction_reference', 'like', "%{$search}%");
            });
        }

        $summaryQuery = clone $query;
        $totalBilled = (clone $summaryQuery)->sum('total_payable_bdt');
        $totalCollected = (clone $summaryQuery)->where('status', 'Paid')->sum('total_payable_bdt');
        $totalUnpaid = (clone $summaryQuery)->where('status', 'Unpaid')->sum('total_payable_bdt');
        $totalOverdue = (clone $summaryQuery)->where('status', 'Overdue')->sum('total_payable_bdt');

        $paidOnlineBdt = (clone $summaryQuery)
            ->where('status', 'Paid')
            ->whereIn('payment_method', ['online_banking', 'Bank Transfer', 'bKash Corporate'])
            ->sum('total_payable_bdt');

        $paidChequeCashBdt = (clone $summaryQuery)
            ->where('status', 'Paid')
            ->whereIn('payment_method', ['cash', 'cheque', 'Cash', 'Cheque'])
            ->sum('total_payable_bdt');

        $paidOnlineCount = (clone $summaryQuery)
            ->where('status', 'Paid')
            ->whereIn('payment_method', ['online_banking', 'Bank Transfer', 'bKash Corporate'])
            ->count();

        $paidChequeCashCount = (clone $summaryQuery)
            ->where('status', 'Paid')
            ->whereIn('payment_method', ['cash', 'cheque', 'Cash', 'Cheque'])
            ->count();

        $invoices = $query->latest()->paginate(25);

        return response()->json([
            'success' => true,
            'summary' => [
                'total_billed_bdt' => round((float) $totalBilled, 2),
                'total_collected_bdt' => round((float) $totalCollected, 2),
                'total_pending_bdt' => round((float) ($totalUnpaid + $totalOverdue), 2),
                'total_unpaid_bdt' => round((float) $totalUnpaid, 2),
                'total_overdue_bdt' => round((float) $totalOverdue, 2),
                'paid_online_bdt' => round((float) $paidOnlineBdt, 2),
                'paid_cheque_cash_bdt' => round((float) $paidChequeCashBdt, 2),
                'paid_online_count' => $paidOnlineCount,
                'paid_cheque_cash_count' => $paidChequeCashCount,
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

        AuditLogger::log(
            action: 'INVOICE_CREATED',
            description: "Generated invoice {$invoice->invoice_no} for {$invoice->billing_month} (Total ৳{$invoice->total_payable_bdt}).",
            request: $request
        );

        if ($invoice->lease && $invoice->lease->tenant_user_id) {
            NotificationService::notifyUser(
                userId: (int) $invoice->lease->tenant_user_id,
                module: 'Billing',
                title: "New Monthly Invoice ({$invoice->invoice_no})",
                message: "Your {$invoice->billing_month} commercial bill for Unit " . ($invoice->unit?->unit_no ?? 'N/A') . " totaling ৳{$invoice->total_payable_bdt} is ready.",
                actionUrl: '/invoices',
                role: 'tenant'
            );
        }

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
     * Accounts Officer / Super Admin payment settlement with optional proof file upload.
     * Supports POST /api/invoices/{id}/pay (and alias /api/invoices/{id}/payment).
     */
    public function recordPayment(RecordPaymentRequest $request, int $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);

        if ($invoice->status === 'Paid') {
            return response()->json([
                'success' => false,
                'message' => "Invoice {$invoice->invoice_no} is already marked as Paid.",
            ], 422);
        }

        $validated = $request->validated();
        $proofPath = $invoice->payment_proof_path;
        $proofUploaded = false;

        if ($request->hasFile('payment_proof')) {
            if ($proofPath) {
                Storage::disk('public')->delete($proofPath);
            }
            $proofPath = $request->file('payment_proof')->store('payment-proofs', 'public');
            $proofUploaded = true;
        }

        $invoice->update([
            'payment_method' => $validated['payment_method'],
            'transaction_reference' => $validated['transaction_reference'] ?? null,
            'payment_proof_path' => $proofPath,
            'paid_by_role' => $request->user()?->role ?? 'accounts_officer',
            'payment_notes' => $validated['payment_notes'] ?? null,
            'status' => 'Paid',
            'paid_at' => !empty($validated['paid_at']) ? Carbon::parse($validated['paid_at']) : Carbon::now(),
        ]);

        $invoice->load(['unit.floor', 'lease.tenant']);

        AuditLogger::log(
            action: 'INVOICE_PAID',
            description: "Invoice {$invoice->invoice_no} marked Paid (৳{$invoice->total_payable_bdt}) via {$invoice->payment_method}.",
            request: $request
        );

        if ($proofUploaded) {
            AuditLogger::log(
                action: 'PAYMENT_PROOF_UPLOADED',
                description: "Payment proof uploaded for invoice {$invoice->invoice_no}.",
                request: $request
            );
        }

        if ($invoice->lease && $invoice->lease->tenant_user_id) {
            $proofMsg = $proofUploaded ? ' Supporting proof has been attached.' : '';
            NotificationService::notifyUser(
                userId: (int) $invoice->lease->tenant_user_id,
                module: 'Billing',
                title: "Payment Verified ({$invoice->invoice_no})",
                message: "Payment of ৳{$invoice->total_payable_bdt} via {$invoice->payment_method} has been verified.{$proofMsg}",
                actionUrl: '/invoices',
                role: 'tenant'
            );
        }

        return response()->json([
            'success' => true,
            'message' => "Payment of ৳{$invoice->total_payable_bdt} recorded via {$invoice->payment_method}.",
            'invoice' => $invoice,
        ]);
    }

    /**
     * Tenant self-service online banking / MFS payment with instant auto-paid reconciliation.
     * Route: POST /api/tenant/invoices/{id}/pay
     */
    public function tenantPay(TenantPayInvoiceRequest $request, int $id): JsonResponse
    {
        $user = $request->user();
        $invoice = Invoice::with(['unit.floor', 'lease.tenant'])->findOrFail($id);

        $ownsInvoice = $invoice->lease && (int) $invoice->lease->tenant_user_id === (int) $user->id;
        if (!$ownsInvoice) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden. You are only authorized to pay invoices for your own leased unit.',
            ], 403);
        }

        if ($invoice->status === 'Paid') {
            return response()->json([
                'success' => false,
                'message' => "Invoice {$invoice->invoice_no} has already been settled.",
            ], 422);
        }

        $validated = $request->validated();
        $proofPath = $invoice->payment_proof_path;
        $proofUploaded = false;

        if ($request->hasFile('payment_proof')) {
            if ($proofPath) {
                Storage::disk('public')->delete($proofPath);
            }
            $proofPath = $request->file('payment_proof')->store('payment-proofs', 'public');
            $proofUploaded = true;
        }

        $provider = $validated['provider_name'];
        $trxRef = $validated['transaction_reference'];
        $combinedRef = Str::contains(strtolower($trxRef), strtolower($provider))
            ? Str::limit($trxRef, 191, '')
            : Str::limit("{$provider} - {$trxRef}", 191, '');

        $invoice->update([
            'payment_method' => 'online_banking',
            'transaction_reference' => $combinedRef,
            'payment_proof_path' => $proofPath,
            'paid_by_role' => 'tenant',
            'payment_notes' => $validated['payment_notes'] ?? "Self-settled via {$provider}",
            'status' => 'Paid',
            'paid_at' => Carbon::now(),
        ]);

        $invoice->refresh()->load(['unit.floor', 'lease.tenant']);

        AuditLogger::log(
            action: 'TENANT_ONLINE_PAYMENT',
            description: "Tenant paid invoice {$invoice->invoice_no} online (৳{$invoice->total_payable_bdt}) via {$combinedRef}.",
            actor: $user,
            request: $request
        );

        if ($proofUploaded) {
            AuditLogger::log(
                action: 'PAYMENT_PROOF_UPLOADED',
                description: "Tenant uploaded online payment proof for invoice {$invoice->invoice_no}.",
                actor: $user,
                request: $request
            );
        }

        NotificationService::notifyRoles(
            roles: ['super_admin', 'accounts_officer'],
            module: 'Billing',
            title: "Tenant Online Payment ({$invoice->invoice_no})",
            message: ($invoice->lease?->company_or_shop_name ?? $user->name) . " paid ৳{$invoice->total_payable_bdt} online via {$combinedRef}.",
            actionUrl: '/billing'
        );

        return response()->json([
            'success' => true,
            'message' => "Online payment confirmed for Invoice {$invoice->invoice_no}. Receipt is now ready.",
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

        AuditLogger::log(
            action: 'INVOICE_OVERDUE',
            description: "Invoice {$invoice->invoice_no} marked Overdue."
        );

        $invoice->load(['unit', 'lease']);
        NotificationService::notifyRoles(
            roles: ['super_admin', 'accounts_officer'],
            module: 'Billing',
            title: "Invoice Overdue ({$invoice->invoice_no})",
            message: "Invoice {$invoice->invoice_no} for Unit " . ($invoice->unit?->unit_no ?? 'N/A') . " (৳{$invoice->total_payable_bdt}) is now marked Overdue.",
            actionUrl: '/billing'
        );

        if ($invoice->lease && $invoice->lease->tenant_user_id) {
            NotificationService::notifyUser(
                userId: (int) $invoice->lease->tenant_user_id,
                module: 'Billing',
                title: "Overdue Payment Alert ({$invoice->invoice_no})",
                message: "Your invoice {$invoice->invoice_no} (৳{$invoice->total_payable_bdt}) is overdue. Please settle immediately via Pay Online.",
                actionUrl: '/invoices',
                role: 'tenant'
            );
        }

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

        $invoiceNo = $invoice->invoice_no;

        if ($invoice->payment_proof_path) {
            Storage::disk('public')->delete($invoice->payment_proof_path);
        }

        $invoice->delete();

        AuditLogger::log(
            action: 'INVOICE_DELETED',
            description: "Deleted unpaid invoice {$invoiceNo}."
        );

        return response()->json([
            'success' => true,
            'message' => "Invoice {$invoice->invoice_no} deleted successfully.",
        ]);
    }
}
