import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Printer, Building2, FileCheck, ShieldCheck } from 'lucide-react';
import { formatBDT, formatDate, formatNumber } from '../../utils/formatters';
import { MotionModal } from '../common/MotionPrimitives';

export default function LeaseAgreementModal({ lease, onClose }) {
  useEffect(() => {
    if (!lease) return;
    document.body.classList.add('printing-modal');
    return () => {
      document.body.classList.remove('printing-modal');
    };
  }, [lease]);

  const unit = lease?.unit || {};
  const floor = unit.floor || {};
  const sizeSqft = Number(unit.size_sqft || 0);
  const baseRent = Number(unit.base_rent_bdt || 0);
  const camRate = Number(unit.cam_rate_per_sqft ?? 15);
  const camTotal = sizeSqft * camRate;
  const estMonthlyTotal = baseRent + camTotal;

  return (
    <MotionModal
      isOpen={Boolean(lease)}
      onClose={onClose}
      maxWidthClass="max-w-[780px]"
      printSheet
    >
      {lease && (
        <>
          {/* Fixed Modal Action Bar (Hidden in Print) */}
          <div className="shrink-0 flex items-center justify-between px-5 py-3 bg-slate-900 text-white border-b border-slate-800 print:hidden">
            <div className="flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-amber-400" />
              <div>
                <h3 className="font-bold text-xs sm:text-sm text-slate-100 uppercase tracking-wide">
                  Official Commercial Lease Agreement
                </h3>
                <p className="text-[10.5px] text-slate-400 font-mono">
                  {lease.agreement_no} &bull; Unit {unit.unit_no || 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </motion.button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                aria-label="Close Agreement Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Preview Body & Compact A4 Lease Sheet */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-100 print:overflow-visible print:p-0 print:bg-white">
            <div className="w-full max-w-[740px] mx-auto bg-white border border-slate-200 shadow-sm rounded-lg p-5 sm:p-6 box-border text-slate-800 text-[11px] leading-[1.38] overflow-x-hidden space-y-3 print:max-w-full print:border-none print:shadow-none print:p-0 print:rounded-none">
              {/* Corporate Header */}
              <div className="flex flex-col sm:flex-row print:flex-row justify-between items-start gap-3 pb-3 border-b-2 border-slate-900 break-inside-avoid">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-950 flex items-center justify-center text-amber-400 shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 uppercase leading-tight">
                        Total Office Center
                      </h1>
                      <p className="text-[11px] text-slate-500">
                        Commercial Complex &amp; Shopping Mall Management Corp.
                      </p>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-slate-500 mt-1">
                    Tangail Commercial Hub &bull; legal@totalofficecenter.com &bull; BIN: <strong>002847192-0101</strong>
                  </p>
                </div>

                <div className="sm:text-right print:text-right space-y-0.5 shrink-0">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      lease.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : lease.status === 'Terminated'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    Contract: {lease.status}
                  </span>
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 pt-0.5">
                    Commercial Tenancy Deed
                  </h2>
                  <p className="font-mono font-bold text-slate-900">
                    {lease.agreement_no} &bull; {formatDate(lease.created_at || lease.start_date)}
                  </p>
                </div>
              </div>

              {/* Parties Identification */}
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 break-inside-avoid">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    First Party — Landlord (Lessor)
                  </span>
                  <p className="text-xs font-bold text-slate-900">
                    Total Office Center Management Corp.
                  </p>
                  <p className="text-slate-600">
                    <strong>Office:</strong> Plot #12-14, Gulshan-2, Dhaka-1212
                  </p>
                  <p className="text-slate-600">
                    <strong>e-TIN:</strong> <span className="font-mono font-semibold">584920193847</span> &bull; <strong>Tel:</strong> +8801700000000
                  </p>
                  <p className="text-slate-600">
                    <strong>Trade Lic:</strong> <span className="font-mono">TRAD/DNCC/028419/2026</span>
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Second Party — Tenant (Lessee)
                  </span>
                  <p className="text-xs font-bold text-slate-900">
                    {lease.company_or_shop_name}
                  </p>
                  <p className="text-slate-700">
                    <strong>Proprietor / MD:</strong> {lease.proprietor_name}
                  </p>
                  <p className="text-slate-700">
                    <strong>12-Digit e-TIN:</strong> <span className="font-mono font-bold">{lease.tin_no}</span> &bull; <strong>Phone:</strong> <span className="font-mono">{lease.phone_bd}</span>
                  </p>
                  <p className="text-slate-700">
                    <strong>Trade Lic:</strong> <span className="font-mono">{lease.trade_license_no}</span>
                    {lease.tenant?.email && <> &bull; <span className="font-mono">{lease.tenant.email}</span></>}
                  </p>
                </div>
              </div>

              {/* Demised Premises & Financial Schedule Table */}
              <div className="rounded-lg border border-slate-300 overflow-hidden break-inside-avoid">
                <div className="bg-slate-900 text-white px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  Schedule I — Demised Premises &amp; Financial Terms (BDT ৳)
                </div>
                <table className="w-full text-left border-collapse text-[11px]">
                  <tbody className="divide-y divide-slate-200 leading-[1.35]">
                    <tr className="bg-white">
                      <td className="py-1.5 px-2.5 font-semibold text-slate-600 w-1/4">Demised Unit</td>
                      <td className="py-1.5 px-2.5 font-bold text-slate-900 w-1/4">
                        Unit {unit.unit_no || 'N/A'} ({unit.unit_type || 'Commercial'})
                      </td>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-600 w-1/4">Floor &amp; Zone</td>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-900 w-1/4">
                        {floor.level_name || 'N/A'} ({floor.zone_type || 'Commercial'})
                      </td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="py-1.5 px-2.5 font-semibold text-slate-600">Floor Area</td>
                      <td className="py-1.5 px-2.5 font-bold text-slate-900 tabular-nums">
                        {formatNumber(sizeSqft)} Sq. Ft.
                      </td>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-600">Contract Tenure</td>
                      <td className="py-1.5 px-2.5 font-bold text-slate-900 whitespace-nowrap">
                        {formatDate(lease.start_date)} → {formatDate(lease.end_date)}
                      </td>
                    </tr>
                    <tr className="bg-white">
                      <td className="py-1.5 px-2.5 font-semibold text-slate-600">Base Monthly Rent</td>
                      <td className="py-1.5 px-2.5 font-bold text-slate-950 tabular-nums whitespace-nowrap">
                        {formatBDT(baseRent)} / mo
                      </td>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-600">CAM Service Rate</td>
                      <td className="py-1.5 px-2.5 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        ৳ {camRate.toFixed(2)}/sqft ({formatBDT(camTotal)})
                      </td>
                    </tr>
                    <tr className="bg-amber-50/60">
                      <td className="py-1.5 px-2.5 font-semibold text-amber-900">Security Deposit</td>
                      <td className="py-1.5 px-2.5 font-bold text-amber-950 tabular-nums whitespace-nowrap">
                        {formatBDT(lease.security_deposit_bdt)}
                      </td>
                      <td className="py-1.5 px-2.5 font-semibold text-amber-900">Advance Rent</td>
                      <td className="py-1.5 px-2.5 font-bold text-amber-950 tabular-nums whitespace-nowrap">
                        {formatBDT(lease.advance_rent_bdt)}
                      </td>
                    </tr>
                    <tr className="bg-slate-100">
                      <td colSpan={2} className="py-1.5 px-2.5 font-bold uppercase tracking-wider text-slate-700">
                        Recurring Monthly Rent + CAM
                      </td>
                      <td colSpan={2} className="py-1.5 px-2.5 text-right font-black text-xs text-slate-950 tabular-nums whitespace-nowrap">
                        {formatBDT(estMonthlyTotal)} / month
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Standard Commercial Covenants & Clauses */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-[10.5px] text-slate-700 break-inside-avoid">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider">
                  Standard Commercial Covenants &amp; Governing Terms
                </h4>
                <ol className="list-decimal list-inside space-y-0.5 leading-[1.38]">
                  <li>
                    <strong>Rent &amp; Utility Settlement:</strong> Monthly Rent, CAM, sub-meter electricity, plus statutory Govt. VAT are billed on the 1st and due by the 10th of each month.
                  </li>
                  <li>
                    <strong>Security Deposit:</strong> {formatBDT(lease.security_deposit_bdt)} is held interest-free and refundable upon handover after deducting arrears or damages.
                  </li>
                  <li>
                    <strong>Statutory Compliance:</strong> Lessee warrants Trade License ({lease.trade_license_no}) and 12-digit e-TIN ({lease.tin_no}) remain valid throughout the term.
                  </li>
                  <li>
                    <strong>Non-Subletting &amp; Maintenance:</strong> Unit {unit.unit_no || 'N/A'} shall not be sublet or altered without written approval. HVAC/electrical issues are logged via Tenant Portal.
                  </li>
                  <li>
                    <strong>Termination Notice:</strong> Either party may terminate upon sixty (60) days&apos; prior written notice after settling all dues.
                  </li>
                </ol>
              </div>

              {/* Execution & Witness Signature Blocks */}
              <div className="pt-3 space-y-3 break-inside-avoid">
                <div className="grid grid-cols-2 gap-8 text-center text-[11px]">
                  <div className="pt-5 border-t border-slate-400">
                    <p className="font-bold text-slate-900 uppercase">For the Landlord (Lessor)</p>
                    <p className="text-[10px] text-slate-500">Authorized Signatory &amp; Official Seal</p>
                  </div>

                  <div className="pt-5 border-t border-slate-400">
                    <p className="font-bold text-slate-900 uppercase">For the Tenant (Lessee)</p>
                    <p className="text-[10px] text-slate-500">
                      {lease.proprietor_name} ({lease.company_or_shop_name}) &bull; e-TIN: {lease.tin_no}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 pt-1 text-[10.5px] text-slate-500">
                  <div className="border-t border-dashed border-slate-300 pt-1">
                    Witness 1 Signature: _______________________
                  </div>
                  <div className="border-t border-dashed border-slate-300 pt-1">
                    Witness 2 Signature: _______________________
                  </div>
                </div>

                <div className="pt-1.5 border-t border-dashed border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Total Office Center &bull; Agreement {lease.agreement_no}</span>
                  <span>A4 Portrait Executed Copy</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </MotionModal>
  );
}
