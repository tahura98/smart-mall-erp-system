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
      maxWidthClass="max-w-[210mm]"
      printSheet
    >
      {lease && (
        <>
          {/* Top Modal Action Bar (Hidden in Print) */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800 print:hidden">
            <div className="flex items-center gap-2.5">
              <FileCheck className="w-5 h-5 text-amber-400" />
              <div>
                <h3 className="font-bold text-sm text-slate-100 uppercase tracking-wide">
                  Official Commercial Lease Agreement
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  {lease.agreement_no} &bull; Unit {unit.unit_no || 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-md"
              >
                <Printer className="w-4 h-4" />
                Print / Save PDF Agreement
              </motion.button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                aria-label="Close Agreement Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Printable Official Lease Document Body */}
          <div className="p-6 sm:p-8 text-slate-800 text-xs leading-relaxed print:p-0 space-y-5">
            {/* Corporate Header */}
            <div className="flex flex-col sm:flex-row print:flex-row justify-between items-start gap-6 pb-4 border-b-2 border-slate-900 break-inside-avoid">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-slate-950 flex items-center justify-center text-amber-400">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 uppercase">
                      Total Office Center
                    </h1>
                    <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      Commercial Complex &amp; Shopping Mall Management Corporation
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 mt-2">
                  Plot #12-14, Commercial District, Gulshan-2, Dhaka-1212, Bangladesh<br />
                  Tel: +880 2 9884123 &bull; Email: legal@totalofficecenter.com<br />
                  <strong>BIN / VAT Reg:</strong> 002847192-0101 &bull; <strong>Corporate Trade License:</strong> TRAD/DNCC/028419/2026
                </p>
              </div>

              <div className="sm:text-right space-y-1">
                <span
                  className={`inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${
                    lease.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : lease.status === 'Terminated'
                      ? 'bg-rose-100 text-rose-800 border-rose-300'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  Contract Status: {lease.status}
                </span>
                <h2 className="text-base font-black text-slate-900 uppercase tracking-tight pt-1">
                  Commercial Tenancy Deed
                </h2>
                <p className="font-mono font-bold text-slate-800">
                  Agreement No: {lease.agreement_no}
                </p>
                <p className="text-[11px] text-slate-500">
                  Executed Date: {formatDate(lease.created_at || lease.start_date)}
                </p>
              </div>
            </div>

            {/* Parties Identification */}
            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 break-inside-avoid">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                  First Party — The Landlord (Lessor)
                </span>
                <p className="text-sm font-black text-slate-900">
                  Total Office Center Management Corp.
                </p>
                <p className="text-slate-600">
                  <strong>Registered Office:</strong> Plot #12-14, Gulshan-2, Dhaka-1212
                </p>
                <p className="text-slate-600">
                  <strong>Landlord e-TIN:</strong> <span className="font-mono font-bold">584920193847</span>
                </p>
                <p className="text-slate-600">
                  <strong>Trade License:</strong> <span className="font-mono">TRAD/DNCC/028419/2026</span>
                </p>
                <p className="text-slate-600">
                  <strong>Authorized Contact:</strong> +8801700000000
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                  Second Party — The Tenant (Lessee)
                </span>
                <p className="text-sm font-black text-slate-900">
                  {lease.company_or_shop_name}
                </p>
                <p className="text-slate-700">
                  <strong>Proprietor / MD:</strong> {lease.proprietor_name}
                </p>
                <p className="text-slate-700">
                  <strong>12-Digit e-TIN:</strong>{' '}
                  <span className="font-mono font-bold text-slate-950">{lease.tin_no}</span>
                </p>
                <p className="text-slate-700">
                  <strong>Trade License No:</strong>{' '}
                  <span className="font-mono font-bold text-slate-950">{lease.trade_license_no}</span>
                </p>
                <p className="text-slate-700">
                  <strong>Registered Phone:</strong>{' '}
                  <span className="font-mono">{lease.phone_bd}</span>
                  {lease.tenant?.email && (
                    <>
                      {' '}&bull; <strong>Portal Email:</strong>{' '}
                      <span className="font-mono">{lease.tenant.email}</span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Demised Premises & Financial Schedule Table */}
            <div className="rounded-xl border border-slate-300 overflow-hidden break-inside-avoid">
              <div className="bg-slate-900 text-white px-4 py-2.5 font-bold uppercase tracking-wider text-[11px] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Schedule I — Demised Premises &amp; Commercial Financial Terms (BDT ৳)
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <tbody className="divide-y divide-slate-200">
                  <tr className="bg-white">
                    <td className="py-2.5 px-4 font-bold text-slate-600 w-1/4">Demised Unit / Space</td>
                    <td className="py-2.5 px-4 font-black text-slate-900 w-1/4">
                      Unit {unit.unit_no || 'N/A'} ({unit.unit_type || 'Commercial'})
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-600 w-1/4">Floor &amp; Zone</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 w-1/4">
                      {floor.level_name || 'N/A'} ({floor.zone_type || 'Commercial'})
                    </td>
                  </tr>
                  <tr className="bg-slate-50/70">
                    <td className="py-2.5 px-4 font-bold text-slate-600">Floor Area (Sq. Ft.)</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {formatNumber(sizeSqft)} Sq. Ft.
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-600">Contract Tenure</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {formatDate(lease.start_date)} to {formatDate(lease.end_date)}
                    </td>
                  </tr>
                  <tr className="bg-white">
                    <td className="py-2.5 px-4 font-bold text-slate-600">Base Monthly Rent</td>
                    <td className="py-2.5 px-4 font-black text-slate-950">
                      {formatBDT(baseRent)} / month
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-600">CAM Service Rate</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      ৳ {camRate.toFixed(2)} / Sq. Ft. ({formatBDT(camTotal)}/mo)
                    </td>
                  </tr>
                  <tr className="bg-amber-50/60">
                    <td className="py-2.5 px-4 font-bold text-amber-900">Security Deposit Held</td>
                    <td className="py-2.5 px-4 font-black text-amber-950">
                      {formatBDT(lease.security_deposit_bdt)}
                    </td>
                    <td className="py-2.5 px-4 font-bold text-amber-900">Advance Rent Adjusted</td>
                    <td className="py-2.5 px-4 font-black text-amber-950">
                      {formatBDT(lease.advance_rent_bdt)}
                    </td>
                  </tr>
                  <tr className="bg-slate-100">
                    <td colSpan={2} className="py-3 px-4 font-extrabold uppercase tracking-wider text-slate-700">
                      Standard Monthly Recurring Rent + CAM (Excl. Electricity &amp; 5% VAT)
                    </td>
                    <td colSpan={2} className="py-3 px-4 text-right font-black text-sm text-slate-950">
                      {formatBDT(estMonthlyTotal)} / month
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Standard Commercial Covenants & Clauses */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-[11px] text-slate-700 break-inside-avoid">
              <h4 className="font-extrabold text-slate-900 uppercase tracking-wider">
                Standard Commercial Covenants &amp; Governing Terms
              </h4>
              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                <li>
                  <strong>Rent &amp; Utility Settlement:</strong> Monthly Base Rent, Common Area Maintenance (CAM), and sub-meter electricity consumption (at statutory DESCO/DPDC commercial tariff) plus 5% Govt. VAT are billed on the 1st and strictly payable by the 10th of each calendar month.
                </li>
                <li>
                  <strong>Security Deposit:</strong> The Security Deposit of {formatBDT(lease.security_deposit_bdt)} is held interest-free by the Landlord and refundable upon peaceful handover of the demised premises after deducting arrears or physical damages.
                </li>
                <li>
                  <strong>Statutory Compliance:</strong> The Tenant warrants that the submitted Trade License ({lease.trade_license_no}) and 12-digit e-TIN ({lease.tin_no}) remain valid throughout the tenancy period and shall comply with all fire safety and complex bylaws.
                </li>
                <li>
                  <strong>Non-Subletting &amp; Maintenance:</strong> The Tenant shall not sublet or structurally alter Unit {unit.unit_no || 'N/A'} without prior written approval from Total Office Center Management Corporation. Central HVAC, elevator, and electrical requests shall be logged via the official Tenant Portal.
                </li>
                <li>
                  <strong>Termination Notice:</strong> Either party may terminate this Deed upon sixty (60) days&apos; prior written notice, subject to settlement of all outstanding invoices.
                </li>
              </ol>
            </div>

            {/* Execution & Witness Signature Blocks */}
            <div className="pt-6 space-y-6 break-inside-avoid">
              <div className="grid grid-cols-2 gap-12 text-center text-xs">
                <div className="pt-8 border-t border-slate-400">
                  <p className="font-extrabold text-slate-900 uppercase">
                    For the Landlord (Lessor)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Authorized Signatory &amp; Official Seal
                  </p>
                  <p className="text-[10px] text-slate-500">Total Office Center Management Corp.</p>
                </div>

                <div className="pt-8 border-t border-slate-400">
                  <p className="font-extrabold text-slate-900 uppercase">
                    For the Tenant (Lessee)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {lease.proprietor_name} ({lease.company_or_shop_name})
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono">
                    e-TIN: {lease.tin_no}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-12 pt-2 text-[11px] text-slate-500">
                <div className="border-t border-dashed border-slate-300 pt-1.5">
                  Witness 1 Signature &amp; Name: ___________________________
                </div>
                <div className="border-t border-dashed border-slate-300 pt-1.5">
                  Witness 2 Signature &amp; Name: ___________________________
                </div>
              </div>

              <div className="pt-2 border-t border-dashed border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
                <span>Total Office Center &bull; Registered Tenancy Agreement ({lease.agreement_no})</span>
                <span>A4 Portrait Executed Copy</span>
              </div>
            </div>
          </div>
        </>
      )}
    </MotionModal>
  );
}
