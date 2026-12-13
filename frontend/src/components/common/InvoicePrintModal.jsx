import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Printer, Building2, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import {
  formatBDT,
  formatDate,
  formatDateTime,
  formatPaymentMethod,
  formatPaidByRole,
} from '../../utils/formatters';
import { MotionModal } from './MotionPrimitives';

export default function InvoicePrintModal({ invoice, onClose }) {
  useEffect(() => {
    if (!invoice) return;
    document.body.classList.add('printing-modal');
    return () => {
      document.body.classList.remove('printing-modal');
    };
  }, [invoice]);

  const getStatusBadge = () => {
    switch (invoice?.status) {
      case 'Paid':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> Paid in Full
          </span>
        );
      case 'Overdue':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300">
            <AlertTriangle className="w-3.5 h-3.5" /> Overdue
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3.5 h-3.5" /> Payment Pending
          </span>
        );
    }
  };

  const unitsConsumed = invoice
    ? Math.max(0, Number(invoice.curr_meter_unit || 0) - Number(invoice.prev_meter_unit || 0))
    : 0;

  return (
    <MotionModal
      isOpen={Boolean(invoice)}
      onClose={onClose}
      maxWidthClass="max-w-[780px]"
      printSheet
    >
      {invoice && (
        <>
          {/* Fixed Control Bar (Hidden when printing) */}
          <div className="shrink-0 flex items-center justify-between px-5 py-3 bg-slate-900 text-white border-b border-slate-800 print:hidden">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-xs sm:text-sm text-slate-100">
                Commercial Invoice &amp; Tax Receipt Preview
              </span>
            </div>
            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </motion.button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Preview Body & Compact A4 Sheet */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-100 print:overflow-visible print:p-0 print:bg-white">
            <div className="w-full max-w-[740px] mx-auto bg-white border border-slate-200 shadow-sm rounded-lg p-5 sm:p-6 box-border text-slate-800 text-xs leading-[1.35] space-y-3 overflow-x-hidden print:max-w-full print:border-none print:shadow-none print:p-0 print:rounded-none">
              {/* Header & Logo */}
              <div className="flex flex-col sm:flex-row print:flex-row justify-between items-start gap-3 pb-3 border-b-2 border-slate-900 break-inside-avoid">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-950 flex items-center justify-center text-amber-400 font-bold shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 uppercase leading-tight">
                        Total Office Center
                      </h1>
                      <p className="text-[11px] text-slate-500">
                        Commercial Complex &amp; Shopping Mall &bull; Dhaka Hub
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Tel: +880 2 9884123 &bull; billing@totalofficecenter.com &bull; BIN: <strong>002847192-0101</strong>
                  </p>
                </div>

                <div className="text-left sm:text-right print:text-right flex flex-col items-start sm:items-end print:items-end shrink-0">
                  <div className="mb-1">{getStatusBadge()}</div>
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                    Official Bill / Tax Receipt
                  </h2>
                  <div className="text-[11px] text-slate-600 mt-0.5 space-y-0.5">
                    <p><strong>Invoice:</strong> <span className="font-mono text-slate-900">{invoice.invoice_no}</span></p>
                    <p><strong>Month:</strong> {invoice.billing_month} &bull; <strong>Issued:</strong> {formatDate(invoice.created_at)}</p>
                  </div>
                </div>
              </div>

              {/* Billed To / Tenant Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] leading-[1.35] break-inside-avoid">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Billed To (Tenant)
                  </span>
                  <p className="text-xs font-bold text-slate-900">
                    {invoice.lease?.company_or_shop_name || 'Commercial Tenant'}
                  </p>
                  <p className="text-slate-600">
                    <strong>Proprietor:</strong> {invoice.lease?.proprietor_name || 'N/A'} &bull; <strong>Phone:</strong> {invoice.lease?.phone_bd || 'N/A'}
                  </p>
                  <p className="text-slate-500">
                    <strong>Trade Lic:</strong> {invoice.lease?.trade_license_no || 'N/A'} &bull; <strong>e-TIN:</strong> {invoice.lease?.tin_no || 'N/A'}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Demised Space
                  </span>
                  <p className="text-xs font-bold text-slate-900">
                    Unit {invoice.unit?.unit_no || 'N/A'} ({invoice.unit?.unit_type || 'Office Suite'})
                  </p>
                  <p className="text-slate-600">
                    <strong>Floor:</strong> {invoice.unit?.floor?.level_name || 'Ground Floor'} ({Number(invoice.unit?.size_sqft || 0).toLocaleString()} Sq. Ft.)
                  </p>
                  <p className="text-slate-500">
                    <strong>Agreement No:</strong> {invoice.lease?.agreement_no || 'Active Commercial Lease'}
                  </p>
                </div>
              </div>

              {/* Itemized Commercial Billing Table */}
              <div className="rounded-lg border border-slate-200 overflow-hidden">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wider">
                      <th className="py-1.5 px-2.5 text-center">#</th>
                      <th className="py-1.5 px-2.5 text-left">Billing Item Description</th>
                      <th className="py-1.5 px-2.5 text-center">Basis / Usage</th>
                      <th className="py-1.5 px-2.5 text-right">Rate (BDT)</th>
                      <th className="py-1.5 px-2.5 text-right">Amount (৳)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-[11px] leading-[1.35]">
                    <tr>
                      <td className="py-1.5 px-2.5 text-center font-semibold text-slate-500">1</td>
                      <td className="py-1.5 px-2.5 text-left">
                        <div className="font-bold text-slate-900">Base Commercial Space Rent</div>
                        <div className="text-[10px] text-slate-500">Monthly contract rent for Unit {invoice.unit?.unit_no}</div>
                      </td>
                      <td className="py-1.5 px-2.5 text-center text-slate-600 whitespace-nowrap">1 Month</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap text-slate-600">—</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">{formatBDT(invoice.rent_amount)}</td>
                    </tr>

                    <tr>
                      <td className="py-1.5 px-2.5 text-center font-semibold text-slate-500">2</td>
                      <td className="py-1.5 px-2.5 text-left">
                        <div className="font-bold text-slate-900">Common Area Maintenance (CAM)</div>
                        <div className="text-[10px] text-slate-500">Central AC, 24/7 Security, Escalators &amp; Janitorial</div>
                      </td>
                      <td className="py-1.5 px-2.5 text-center text-slate-600 whitespace-nowrap">{Number(invoice.unit?.size_sqft || 0)} Sq. Ft.</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap text-slate-600">৳ {Number(invoice.unit?.cam_rate_per_sqft || 15).toFixed(2)}/sqft</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">{formatBDT(invoice.cam_charge)}</td>
                    </tr>

                    <tr>
                      <td className="py-1.5 px-2.5 text-center font-semibold text-slate-500">3</td>
                      <td className="py-1.5 px-2.5 text-left">
                        <div className="font-bold text-slate-900">Utility &amp; Sub-Meter Electricity</div>
                        <div className="text-[10px] text-slate-500">
                          Meter: {Number(invoice.prev_meter_unit).toFixed(2)} → {Number(invoice.curr_meter_unit).toFixed(2)} kWh
                        </div>
                      </td>
                      <td className="py-1.5 px-2.5 text-center text-slate-600 whitespace-nowrap">{unitsConsumed.toFixed(2)} Units</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap text-slate-600">৳ {Number(invoice.unit_rate || 12.50).toFixed(2)}/kWh</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">{formatBDT(invoice.electricity_bill)}</td>
                    </tr>

                    <tr>
                      <td className="py-1.5 px-2.5 text-center font-semibold text-slate-500">4</td>
                      <td className="py-1.5 px-2.5 text-left">
                        <div className="font-bold text-slate-900">Commercial VAT (Govt. of Bangladesh)</div>
                        <div className="text-[10px] text-slate-500">Statutory commercial tax</div>
                      </td>
                      <td className="py-1.5 px-2.5 text-center text-slate-600 whitespace-nowrap">{Number(invoice.vat_percentage || 0).toFixed(2)}%</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap text-slate-600">—</td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">{formatBDT(invoice.vat_amount)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-xs">
                      <td colSpan={4} className="py-1.5 px-2.5 text-right uppercase tracking-wider text-slate-700">
                        Grand Total Payable (BDT):
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums whitespace-nowrap text-sm text-slate-950 font-black">
                        {formatBDT(invoice.total_payable_bdt)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Payment Information if Paid */}
              {invoice.status === 'Paid' && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] space-y-1.5 break-inside-avoid">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                      Official Money Receipt &amp; Settlement
                    </span>
                    {invoice.paid_by_role && (
                      <span className="text-[10px] font-bold text-emerald-800 px-2 py-0.5 rounded bg-emerald-100 border border-emerald-200">
                        {formatPaidByRole(invoice.paid_by_role)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-2 text-slate-800">
                    <div>
                      <span className="text-slate-500">Channel:</span>
                      <p className="font-bold text-emerald-900">{formatPaymentMethod(invoice.payment_method)}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Reference:</span>
                      <p className="font-mono font-bold text-emerald-900 truncate">{invoice.transaction_reference || 'TOC-CONFIRMED'}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Settled On:</span>
                      <p className="font-bold text-emerald-900">{formatDateTime(invoice.paid_at || invoice.updated_at)}</p>
                    </div>
                  </div>
                  {invoice.payment_notes && (
                    <p className="text-[10.5px] text-emerald-900 pt-1 border-t border-emerald-200/70">
                      <strong>Notes:</strong> {invoice.payment_notes}
                    </p>
                  )}
                </div>
              )}

              {/* Terms & Signatures */}
              <div className="pt-3 border-t border-slate-200 break-inside-avoid space-y-4">
                <p className="text-[10.5px] text-slate-500 leading-[1.35]">
                  * Payment is due by the 10th of each month via BEFTN/NPSB Bank Transfer or bKash Corporate quoting your Unit No. Late settlements incur a 2% monthly service charge.
                </p>

                <div className="grid grid-cols-2 gap-10 pt-4 text-center text-[11px] text-slate-600">
                  <div className="border-t border-slate-400 pt-1.5">
                    <p className="font-bold text-slate-800">Prepared By (Accounts Dept)</p>
                    <p className="text-[10px] text-slate-500">Total Office Center ERP</p>
                  </div>
                  <div className="border-t border-slate-400 pt-1.5">
                    <p className="font-bold text-slate-800">Authorized Officer &amp; Seal</p>
                    <p className="text-[10px] text-slate-500">Management Corporation</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-dashed border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Total Office Center &bull; Official Tax Invoice</span>
                  <span>A4 Portrait Standard Receipt</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </MotionModal>
  );
}
