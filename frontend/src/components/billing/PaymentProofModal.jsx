import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Printer,
  ExternalLink,
  FileText,
  CheckCircle2,
  ShieldCheck,
  Banknote,
} from 'lucide-react';
import {
  formatBDT,
  formatDateTime,
  formatPaymentMethod,
  formatPaidByRole,
} from '../../utils/formatters';
import { MotionModal } from '../common/MotionPrimitives';

export default function PaymentProofModal({ invoice, onClose }) {
  useEffect(() => {
    if (!invoice) return;
    document.body.classList.add('printing-modal');
    return () => {
      document.body.classList.remove('printing-modal');
    };
  }, [invoice]);

  const proofUrl = invoice
    ? invoice.payment_proof_url ||
      (invoice.payment_proof_path
        ? `/storage/${String(invoice.payment_proof_path).replace(/^\/?(storage\/)?/, '')}`
        : null)
    : null;

  const isPdf = Boolean(proofUrl && proofUrl.toLowerCase().endsWith('.pdf'));

  return (
    <MotionModal
      isOpen={Boolean(invoice)}
      onClose={onClose}
      maxWidthClass="max-w-[780px]"
      printSheet
    >
      {invoice && (
        <>
          {/* Fixed Modal Bar */}
          <div className="shrink-0 flex items-center justify-between px-5 py-3 bg-slate-900 text-white border-b border-slate-800 print:hidden">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <div>
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-100">
                  Payment Proof &amp; Audit Attachment
                </h3>
                <p className="text-[10.5px] text-slate-400 font-mono">
                  Invoice #{invoice.invoice_no} &bull; Unit {invoice.unit?.unit_no || 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {proofUrl && (
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Raw File
                </a>
              )}
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold uppercase tracking-wider transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Proof
              </motion.button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close Proof Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Preview Body & Compact A4 Sheet */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-100 print:overflow-visible print:p-0 print:bg-white">
            <div className="w-full max-w-[740px] mx-auto bg-white border border-slate-200 shadow-sm rounded-lg p-5 sm:p-6 space-y-3 text-xs leading-[1.35] box-border overflow-x-hidden print:max-w-full print:border-none print:shadow-none print:p-0 print:rounded-none">
            <div className="flex flex-col sm:flex-row print:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 break-inside-avoid">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
                  Total Office Center &bull; Payment Verification Record
                </span>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 mt-0.5">
                  {invoice.lease?.company_or_shop_name || `Unit ${invoice.unit?.unit_no || 'N/A'}`}
                </h2>
                <p className="text-xs text-slate-500">
                  Invoice: <strong className="font-mono text-slate-800">{invoice.invoice_no}</strong> &bull; Period:{' '}
                  <strong>{invoice.billing_month}</strong>
                </p>
              </div>

              <div className="sm:text-right print:text-right">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[10px] uppercase">
                  <CheckCircle2 className="w-3 h-3" /> {invoice.status}
                </span>
                <div className="text-base font-bold text-slate-950 tabular-nums mt-1">
                  {formatBDT(invoice.total_payable_bdt)}
                </div>
              </div>
            </div>

            {/* Audit Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 break-inside-avoid">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Method</span>
                <span className="font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                  <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                  {formatPaymentMethod(invoice.payment_method)}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Transaction / Cheque Ref
                </span>
                <span className="font-mono font-bold text-slate-900 block mt-0.5 break-all">
                  {invoice.transaction_reference || '—'}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Recorded By
                </span>
                <span className="font-bold text-slate-900 block mt-0.5">
                  {formatPaidByRole(invoice.paid_by_role) || 'Accounts Desk'}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Settled At
                </span>
                <span className="font-semibold text-slate-800 block mt-0.5">
                  {formatDateTime(invoice.paid_at || invoice.updated_at)}
                </span>
              </div>
            </div>

            {invoice.payment_notes && (
              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-950">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                  Reconciliation Notes
                </span>
                <p className="mt-0.5 font-medium">{invoice.payment_notes}</p>
              </div>
            )}

            {/* Proof Viewer */}
            <div className="rounded-2xl border border-slate-200 bg-slate-100/70 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-200/70 border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-slate-600" />
                  Uploaded Supporting Document
                </span>
                {proofUrl && (
                  <span className="font-mono text-[10px] text-slate-500">{proofUrl}</span>
                )}
              </div>

              {!proofUrl ? (
                <div className="p-12 text-center text-slate-500">
                  No proof image or PDF attachment was uploaded for this payment.
                </div>
              ) : isPdf ? (
                <div className="p-2 bg-white">
                  <iframe
                    src={proofUrl}
                    title={`Proof PDF ${invoice.invoice_no}`}
                    className="w-full h-[460px] rounded-xl border border-slate-200"
                  />
                </div>
              ) : (
                <div className="p-4 flex justify-center bg-white">
                  <img
                    src={proofUrl}
                    alt={`Payment proof for ${invoice.invoice_no}`}
                    className="max-h-[520px] print:max-h-[165mm] w-auto object-contain rounded-xl border border-slate-200 shadow-sm"
                  />
                </div>
              )}
            </div>
          </div>
          </div>
        </>
      )}
    </MotionModal>
  );
}
