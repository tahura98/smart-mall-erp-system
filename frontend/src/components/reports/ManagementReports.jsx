import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../api/axios';
import {
  formatBDT,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPaymentMethod,
} from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import {
  Printer,
  RefreshCw,
  FileSpreadsheet,
  Building2,
  Banknote,
  Layers,
  Car,
  Calendar,
  Filter,
  RotateCcw,
  Wrench,
  Clock,
  Receipt,
} from 'lucide-react';
import ToastBanner from '../common/ToastBanner';
import {
  StaggerGrid,
  StaggerItem,
  HoverCard,
  AnimatedNumber,
  AnimatedTabs,
} from '../common/MotionPrimitives';
import { GENTLE_SPRING } from '../../utils/motionConfig';

export default function ManagementReports() {
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [generatedAt, setGeneratedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [activeScope, setActiveScope] = useState('all');
  const [filters, setFilters] = useState({
    month: '',
    from_date: '',
    to_date: '',
  });

  const fetchReport = async (overrideFilters = filters) => {
    setLoading(true);
    setFeedback(null);
    try {
      const params = new URLSearchParams();
      if (overrideFilters.month) params.append('month', overrideFilters.month);
      if (overrideFilters.from_date) params.append('from_date', overrideFilters.from_date);
      if (overrideFilters.to_date) params.append('to_date', overrideFilters.to_date);

      const queryStr = params.toString();
      const res = await api.get(`/reports/summary${queryStr ? `?${queryStr}` : ''}`);
      setReport(res.data?.report || null);
      setGeneratedAt(res.data?.generated_at || new Date().toISOString());
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to generate management reports.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const handleApplyFilters = (e) => {
    e.preventDefault();
    if (filters.from_date && filters.to_date && new Date(filters.to_date) < new Date(filters.from_date)) {
      setFeedback({ type: 'error', message: 'To Date cannot be earlier than From Date.' });
      return;
    }
    fetchReport(filters);
  };

  const handleResetFilters = () => {
    const clean = { month: '', from_date: '', to_date: '' };
    setFilters(clean);
    fetchReport(clean);
  };

  const fin = report?.financial_summary?.totals || {};
  const invoices = report?.financial_summary?.invoices || [];
  const dueInvoices = invoices.filter((i) => i.status !== 'Paid');
  const paidInvoices = invoices.filter((i) => i.status === 'Paid');

  const occ = report?.occupancy_registry?.totals || {};
  const floorBreakdown = report?.occupancy_registry?.floor_breakdown || [];
  const unitsList = report?.occupancy_registry?.units_list || [];
  const activeLeases = report?.occupancy_registry?.active_leases || [];
  const expiringLeases = report?.occupancy_registry?.expiring_leases || activeLeases;

  const maint = report?.maintenance_summary?.totals || {};
  const ticketsList = report?.maintenance_summary?.tickets || [];

  const park = report?.parking_summary?.totals || {};
  const parkByType = report?.parking_summary?.by_vehicle_type || {};
  const parkByZone = report?.parking_summary?.by_zone || [];
  const parkingLogs = report?.parking_summary?.logs || [];

  const periodLabel = filters.month
    ? `Month: ${report?.filters?.month_label || filters.month}`
    : filters.from_date || filters.to_date
    ? `Range: ${filters.from_date || 'Start'} to ${filters.to_date || 'Present'}`
    : 'All Recorded Periods';

  const getDaysRemaining = (endDateStr) => {
    if (!endDateStr) return null;
    const diffMs = new Date(endDateStr).getTime() - Date.now();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-4 overflow-x-hidden print:overflow-visible">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Top Screen Controls Header (Hidden on Print) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200 print:hidden">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Executive Management Reports
            
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.98 }}
            transition={GENTLE_SPRING}
            type="button"
            onClick={() => fetchReport(filters)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-600 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.98 }}
            transition={GENTLE_SPRING}
            type="button"
            onClick={() => window.print()}
            disabled={loading || !report}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 text-xs font-bold uppercase tracking-wider transition-colors shadow-md"
          >
            <Printer className="w-4 h-4" />
            Print / Save
          </motion.button>
        </div>
      </div>

      {/* Filters & Report Section Tabs (Hidden on Print) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4 print:hidden">
        <div className="pb-3 border-b border-slate-100">
          <AnimatedTabs
            layoutId="reportScopeTabPill"
            activeId={activeScope}
            onChange={setActiveScope}
            tabs={[
              { id: 'all', label: 'Consolidated', icon: FileSpreadsheet },
              { id: 'financial', label: 'Financial Summary', icon: Banknote },
              { id: 'collection', label: 'Collection & Dues', icon: Receipt },
              { id: 'occupancy', label: 'Occupancy & Units', icon: Layers },
              { id: 'lease_expiry', label: 'Lease Expiry', icon: Clock },
              { id: 'maintenance', label: 'Maintenance', icon: Wrench },
              { id: 'parking', label: 'Parking', icon: Car },
            ]}
          />
        </div>

        <form onSubmit={handleApplyFilters} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-600" />
              Billing Month
            </label>
            <input
              type="month"
              value={filters.month}
              onChange={(e) => setFilters({ ...filters, month: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">From Date</label>
            <input
              type="date"
              value={filters.from_date}
              onChange={(e) => setFilters({ ...filters, from_date: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">To Date</label>
            <input
              type="date"
              value={filters.to_date}
              onChange={(e) => setFilters({ ...filters, to_date: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold uppercase tracking-wider transition-colors"
            >
              <Filter className="w-3.5 h-3.5" />
              Apply
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold inline-flex items-center"
              title="Reset Filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </form>
      </div>

      {/* Standardized Responsive A4 Sheet Container (max-w-[794px] / 210mm) */}
      {loading ? (
        <div className="w-full max-w-[794px] mx-auto bg-white rounded-lg border border-slate-200 p-16 flex flex-col items-center justify-center text-slate-500 shadow-sm">
          <RefreshCw className="w-7 h-7 animate-spin text-amber-500 mb-2" />
          <p className="text-xs font-bold uppercase tracking-wider"> Management Report...</p>
        </div>
      ) : (
        <div >
          {/* Official Corporate Report Header */}
          <div className="flex flex-col sm:flex-row print:flex-row justify-between items-start gap-3 pb-3 border-b-2 border-slate-900 break-inside-avoid">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-slate-950 flex items-center justify-center text-amber-400 shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-slate-900 uppercase leading-tight">
                    Total Office Center
                  </h1>
                  <p className="text-xs text-slate-500">
                    Official Management &amp; Audit Statement &bull; {periodLabel}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug pt-1">
                Dhaka Commercial Hub, Bangladesh &bull; BIN: <strong className="text-slate-700">002847192-0101</strong>
              </p>
            </div>

            <div className="sm:text-right text-[11px] text-slate-600 space-y-0.5 shrink-0">
              
              <p><strong>Generated:</strong> {formatDateTime(generatedAt)}</p>
              <p><strong>Officer:</strong> {user?.name || 'Authorized Officer'}</p>
            </div>
          </div>

          {/* 1. FINANCIAL SUMMARY */}
          {(activeScope === 'all' || activeScope === 'financial') && (
            <StaggerGrid className="space-y-3">
              <StaggerItem>
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 break-inside-avoid">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                    Financial &amp; Invoice Summary
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Collection Rate: <strong className="text-emerald-700">{fin.collection_rate_pct || 0}%</strong>
                  </span>
                </div>
              </StaggerItem>

              <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2.5 break-inside-avoid">
                <HoverCard className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Total Billed</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    <AnimatedNumber value={fin.total_billed_bdt || 0} formatter={(v) => formatBDT(v)} />
                  </span>
                  <span className="text-[10px] text-slate-500">{fin.invoice_count || 0} Statements</span>
                </HoverCard>

                <HoverCard className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
                  <span className="text-[11px] font-medium text-emerald-700 block">Total Collected</span>
                  <span className="text-base font-bold text-emerald-800 tabular-nums mt-0.5 block">
                    <AnimatedNumber value={fin.total_collected_bdt || 0} formatter={(v) => formatBDT(v)} />
                  </span>
                  <span className="text-[10px] text-emerald-700">{fin.paid_count || 0} Settled</span>
                </HoverCard>

                <HoverCard className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-200">
                  <span className="text-[11px] font-medium text-rose-700 block">Receivables Due</span>
                  <span className="text-base font-bold text-rose-800 tabular-nums mt-0.5 block">
                    <AnimatedNumber value={fin.total_due_bdt || 0} formatter={(v) => formatBDT(v)} />
                  </span>
                  <span className="text-[10px] text-rose-700">
                    {(fin.unpaid_count || 0) + (fin.overdue_count || 0)} Pending
                  </span>
                </HoverCard>

                <HoverCard className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200">
                  <span className="text-[11px] font-medium text-amber-800 block">CAM + Utility</span>
                  <span className="text-base font-bold text-amber-950 tabular-nums mt-0.5 block">
                    {formatBDT((fin.total_cam_bdt || 0) + (fin.total_electricity_bdt || 0))}
                  </span>
                  <span className="text-[10px] text-amber-800">VAT: {formatBDT(fin.total_vat_bdt)}</span>
                </HoverCard>
              </div>

              <StaggerItem>
                {invoices.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-4 text-center bg-slate-50 rounded-lg border border-slate-200">
                    No commercial invoices recorded for the selected period.
                  </p>
                ) : (
                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wider">
                          <th className="px-2.5 py-1.5 text-center">Invoice No</th>
                          <th className="px-2.5 py-1.5 text-left">Unit &amp; Tenant</th>
                          <th className="px-2.5 py-1.5 text-center">Month</th>
                          <th className="px-2.5 py-1.5 text-right">Rent</th>
                          <th className="px-2.5 py-1.5 text-right">CAM + Util.</th>
                          <th className="px-2.5 py-1.5 text-right">Total (৳)</th>
                          <th className="px-2.5 py-1.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {invoices.map((inv) => {
                          const camUtil = (Number(inv.cam_charge) || 0) + (Number(inv.electricity_bill) || 0) + (Number(inv.vat_amount) || 0);
                          return (
                            <tr key={inv.id} className="hover:bg-slate-50/90 text-[11px] leading-[1.35]">
                              <td className="px-2.5 py-1.5 text-center font-mono font-semibold text-slate-900 whitespace-nowrap">
                                {inv.invoice_no}
                              </td>
                              <td className="px-2.5 py-1.5 text-left">
                                <span className="font-semibold text-slate-800">Unit {inv.unit?.unit_no || 'N/A'}</span>
                                <span className="block text-[10px] text-slate-500 truncate max-w-[185px]">
                                  {inv.lease?.company_or_shop_name || 'N/A'}
                                </span>
                              </td>
                              <td className="px-2.5 py-1.5 text-center text-slate-600 whitespace-nowrap">
                                {inv.billing_month}
                              </td>
                              <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap text-slate-700">
                                {formatBDT(inv.rent_amount)}
                              </td>
                              <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap text-slate-600">
                                {formatBDT(camUtil)}
                              </td>
                              <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">
                                {formatBDT(inv.total_payable_bdt)}
                              </td>
                              <td className="px-2.5 py-1.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                    inv.status === 'Paid'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : inv.status === 'Overdue'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {inv.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </StaggerItem>
            </StaggerGrid>
          )}

          {/* 2. COLLECTION & DUES */}
          {activeScope === 'collection' && (
            <StaggerGrid className="space-y-3">
              <StaggerItem>
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 break-inside-avoid">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-rose-600" />
                    Payment Collection &amp; Outstanding Dues Ledger
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    {paidInvoices.length} Paid &bull; {dueInvoices.length} Outstanding
                  </span>
                </div>
              </StaggerItem>

              <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2.5 break-inside-avoid">
                <HoverCard className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
                  <span className="text-[11px] font-medium text-emerald-700 block">Settled Amount</span>
                  <span className="text-base font-bold text-emerald-800 tabular-nums mt-0.5 block">
                    {formatBDT(fin.total_collected_bdt)}
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200">
                  <span className="text-[11px] font-medium text-amber-800 block">Unpaid Current</span>
                  <span className="text-base font-bold text-amber-900 tabular-nums mt-0.5 block">
                    {formatBDT(fin.total_unpaid_bdt)}
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-200">
                  <span className="text-[11px] font-medium text-rose-700 block">Overdue Arrears</span>
                  <span className="text-base font-bold text-rose-800 tabular-nums mt-0.5 block">
                    {formatBDT(fin.total_overdue_bdt)}
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Collection %</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {fin.collection_rate_pct || 0}%
                  </span>
                </HoverCard>
              </div>

              <StaggerItem>
                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wider">
                        <th className="px-2.5 py-1.5 text-center">Invoice No</th>
                        <th className="px-2.5 py-1.5 text-left">Tenant / Unit</th>
                        <th className="px-2.5 py-1.5 text-center">Month</th>
                        <th className="px-2.5 py-1.5 text-left">Channel &amp; Ref</th>
                        <th className="px-2.5 py-1.5 text-right">Amount (৳)</th>
                        <th className="px-2.5 py-1.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50/90 text-[11px] leading-[1.35]">
                          <td className="px-2.5 py-1.5 text-center font-mono font-semibold whitespace-nowrap">
                            {inv.invoice_no}
                          </td>
                          <td className="px-2.5 py-1.5 text-left">
                            <span className="font-semibold text-slate-800">
                              {inv.lease?.company_or_shop_name || 'N/A'}
                            </span>
                            <span className="block text-[10px] text-slate-500">Unit {inv.unit?.unit_no || 'N/A'}</span>
                          </td>
                          <td className="px-2.5 py-1.5 text-center text-slate-600 whitespace-nowrap">
                            {inv.billing_month}
                          </td>
                          <td className="px-2.5 py-1.5 text-left">
                            <span className="font-medium text-slate-800">
                              {inv.payment_method ? formatPaymentMethod(inv.payment_method) : 'Awaiting Payment'}
                            </span>
                            {inv.transaction_reference && (
                              <span className="block font-mono text-[10px] text-slate-500">
                                {inv.transaction_reference}
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">
                            {formatBDT(inv.total_payable_bdt)}
                          </td>
                          <td className="px-2.5 py-1.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                inv.status === 'Paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : inv.status === 'Overdue'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </StaggerItem>
            </StaggerGrid>
          )}

          {/* 3. OCCUPANCY & UNITS */}
          {(activeScope === 'all' || activeScope === 'occupancy') && (
            <StaggerGrid className="space-y-3 pt-1">
              <StaggerItem>
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 break-inside-avoid">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-600" />
                    Space Occupancy &amp; Unit Inventory
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Occupancy: <strong className="text-slate-900">{occ.occupancy_rate_pct || 0}%</strong>
                  </span>
                </div>
              </StaggerItem>

              <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2.5 break-inside-avoid">
                <HoverCard className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Occupied Units</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {occ.occupied_units || 0} / {occ.total_units || 0}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {occ.vacant_units || 0} Vacant &bull; {occ.maintenance_units || 0} Maint.
                  </span>
                </HoverCard>

                <HoverCard className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Area Leased</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {formatNumber(occ.occupied_sqft)} sqft
                  </span>
                  <span className="text-[10px] text-slate-500">Total: {formatNumber(occ.total_sqft)} sqft</span>
                </HoverCard>

                <HoverCard className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200">
                  <span className="text-[11px] font-medium text-amber-800 block">Security Deposits</span>
                  <span className="text-base font-bold text-amber-950 tabular-nums mt-0.5 block">
                    {formatBDT(occ.total_security_deposits_bdt)}
                  </span>
                  <span className="text-[10px] text-amber-800">{occ.active_leases_count || 0} Contracts</span>
                </HoverCard>

                <HoverCard className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
                  <span className="text-[11px] font-medium text-emerald-700 block">Monthly Roll</span>
                  <span className="text-base font-bold text-emerald-800 tabular-nums mt-0.5 block">
                    {formatBDT((occ.monthly_contracted_rent_bdt || 0) + (occ.monthly_contracted_cam_bdt || 0))}
                  </span>
                  <span className="text-[10px] text-emerald-700">Rent + Contract CAM</span>
                </HoverCard>
              </div>

              {floorBreakdown.length > 0 && (
                <StaggerItem>
                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 text-[10px] font-semibold uppercase tracking-wider">
                          <th className="px-2.5 py-1.5 text-left">Floor &amp; Block</th>
                          <th className="px-2.5 py-1.5 text-left">Zone Classification</th>
                          <th className="px-2.5 py-1.5 text-right">Units (Occ/Tot)</th>
                          <th className="px-2.5 py-1.5 text-right">Sq. Ft.</th>
                          <th className="px-2.5 py-1.5 text-right">Occupancy %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {floorBreakdown.map((fl) => (
                          <tr key={fl.id} className="text-[11px] leading-[1.35]">
                            <td className="px-2.5 py-1.5 text-left font-semibold text-slate-900">
                              {fl.level_name} ({fl.block_code})
                            </td>
                            <td className="px-2.5 py-1.5 text-left text-slate-600">{fl.zone_type}</td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap">
                              {fl.occupied_units} / {fl.total_units}
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap">
                              {formatNumber(fl.occupied_sqft)} / {formatNumber(fl.total_sqft)}
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums font-bold text-slate-900">
                              {fl.occupancy_rate_pct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </StaggerItem>
              )}

              {activeScope === 'occupancy' && unitsList.length > 0 && (
                <StaggerItem>
                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wider">
                          <th className="px-2.5 py-1.5 text-center">Unit No</th>
                          <th className="px-2.5 py-1.5 text-left">Floor &amp; Tenant</th>
                          <th className="px-2.5 py-1.5 text-left">Category</th>
                          <th className="px-2.5 py-1.5 text-right">Area (Sq. Ft.)</th>
                          <th className="px-2.5 py-1.5 text-right">Base Rent (৳)</th>
                          <th className="px-2.5 py-1.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {unitsList.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/90 text-[11px] leading-[1.35]">
                            <td className="px-2.5 py-1.5 text-center font-mono font-semibold text-slate-900 whitespace-nowrap">
                              {u.unit_no}
                            </td>
                            <td className="px-2.5 py-1.5 text-left">
                              <span className="font-semibold text-slate-800">{u.floor?.level_name || 'N/A'}</span>
                              <span className="block text-[10px] text-slate-500">
                                {u.active_lease?.company_or_shop_name || 'No active tenant'}
                              </span>
                            </td>
                            <td className="px-2.5 py-1.5 text-left text-slate-600">{u.unit_type}</td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap">
                              {formatNumber(u.size_sqft)}
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">
                              {formatBDT(u.base_rent_bdt)}
                            </td>
                            <td className="px-2.5 py-1.5 text-center whitespace-nowrap">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                  u.status === 'Occupied'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : u.status === 'Maintenance'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {u.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </StaggerItem>
              )}
            </StaggerGrid>
          )}

          {/* 4. LEASE EXPIRY & ACTIVE CONTRACTS */}
          {(activeScope === 'all' || activeScope === 'lease_expiry') && (
            <StaggerGrid className="space-y-3 pt-1">
              <StaggerItem>
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 break-inside-avoid">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    {activeScope === 'lease_expiry'
                      ? 'Lease Expiry & Renewal Schedule'
                      : 'Active Commercial Lease Registry'}
                  </h3>
                  <span className="text-[11px] text-slate-500">{activeLeases.length} Active Deeds</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                {expiringLeases.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-4 text-center bg-slate-50 rounded-lg border border-slate-200">
                    No active commercial leases currently on record.
                  </p>
                ) : (
                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wider">
                          <th className="px-2.5 py-1.5 text-center">Agreement No</th>
                          <th className="px-2.5 py-1.5 text-left">Tenant &amp; Unit</th>
                          <th className="px-2.5 py-1.5 text-center">12-Digit e-TIN</th>
                          <th className="px-2.5 py-1.5 text-right">Deposit (৳)</th>
                          <th className="px-2.5 py-1.5 text-center">End Date</th>
                          <th className="px-2.5 py-1.5 text-center">Term Left</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {expiringLeases.map((l) => {
                          const daysLeft = getDaysRemaining(l.end_date);
                          const isSoon = daysLeft !== null && daysLeft <= 180;
                          return (
                            <tr key={l.id} className="hover:bg-slate-50/90 text-[11px] leading-[1.35]">
                              <td className="px-2.5 py-1.5 text-center font-mono font-semibold text-slate-900 whitespace-nowrap">
                                {l.agreement_no}
                              </td>
                              <td className="px-2.5 py-1.5 text-left">
                                <span className="font-semibold text-slate-900">{l.company_or_shop_name}</span>
                                <span className="block text-[10px] text-slate-500">
                                  Unit {l.unit?.unit_no || 'N/A'} ({l.unit?.floor?.level_name})
                                </span>
                              </td>
                              <td className="px-2.5 py-1.5 text-center font-mono text-[11px] text-slate-700 whitespace-nowrap">
                                {l.tin_no}
                              </td>
                              <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">
                                {formatBDT(l.security_deposit_bdt)}
                              </td>
                              <td className="px-2.5 py-1.5 text-center whitespace-nowrap text-slate-700">
                                {formatDate(l.end_date)}
                              </td>
                              <td className="px-2.5 py-1.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                    daysLeft !== null && daysLeft < 0
                                      ? 'bg-rose-100 text-rose-800'
                                      : isSoon
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {daysLeft === null ? l.status : daysLeft < 0 ? 'Expired' : `${daysLeft}d`}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </StaggerItem>
            </StaggerGrid>
          )}

          {/* 5. MAINTENANCE SUMMARY */}
          {(activeScope === 'all' || activeScope === 'maintenance') && (
            <StaggerGrid className="space-y-3 pt-1">
              <StaggerItem>
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 break-inside-avoid">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-sky-600" />
                    Facility Maintenance Summary
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    {maint.total_tickets || 0} Tickets ({maint.urgent_count || 0} Urgent)
                  </span>
                </div>
              </StaggerItem>

              <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2.5 break-inside-avoid">
                <HoverCard className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Total Tickets</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {maint.total_tickets || 0}
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200">
                  <span className="text-[11px] font-medium text-amber-800 block">Open Queue</span>
                  <span className="text-base font-bold text-amber-900 tabular-nums mt-0.5 block">
                    {maint.open_count || 0}
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-sky-50/60 border border-sky-200">
                  <span className="text-[11px] font-medium text-sky-700 block">In Progress</span>
                  <span className="text-base font-bold text-sky-800 tabular-nums mt-0.5 block">
                    {maint.in_progress_count || 0}
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
                  <span className="text-[11px] font-medium text-emerald-700 block">Resolved</span>
                  <span className="text-base font-bold text-emerald-800 tabular-nums mt-0.5 block">
                    {maint.resolved_count || 0}
                  </span>
                </HoverCard>
              </div>

              {ticketsList.length > 0 && (
                <StaggerItem>
                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wider">
                          <th className="px-2.5 py-1.5 text-center">Ticket ID</th>
                          <th className="px-2.5 py-1.5 text-center">Unit</th>
                          <th className="px-2.5 py-1.5 text-left">Category &amp; Issue Summary</th>
                          <th className="px-2.5 py-1.5 text-center">Priority</th>
                          <th className="px-2.5 py-1.5 text-center">Status</th>
                          <th className="px-2.5 py-1.5 text-center">Reported</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ticketsList.map((t) => (
                          <tr key={t.id} className="hover:bg-slate-50/90 text-[11px] leading-[1.35]">
                            <td className="px-2.5 py-1.5 text-center font-mono font-semibold text-slate-900 whitespace-nowrap">
                              {t.ticket_no}
                            </td>
                            <td className="px-2.5 py-1.5 text-center font-semibold text-slate-700 whitespace-nowrap">
                              {t.unit?.unit_no || 'Common'}
                            </td>
                            <td className="px-2.5 py-1.5 text-left">
                              <span className="font-semibold text-slate-800">{t.issue_category}: </span>
                              <span className="text-slate-600">{t.description}</span>
                            </td>
                            <td className="px-2.5 py-1.5 text-center whitespace-nowrap">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                  t.priority === 'Urgent'
                                    ? 'bg-rose-100 text-rose-800'
                                    : t.priority === 'High'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {t.priority}
                              </span>
                            </td>
                            <td className="px-2.5 py-1.5 text-center whitespace-nowrap font-semibold text-slate-800">
                              {t.status}
                            </td>
                            <td className="px-2.5 py-1.5 text-center whitespace-nowrap text-slate-600">
                              {formatDate(t.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </StaggerItem>
              )}
            </StaggerGrid>
          )}

          {/* 6. BASEMENT PARKING SUMMARY */}
          {(activeScope === 'all' || activeScope === 'parking') && (
            <StaggerGrid className="space-y-3 pt-1">
              <StaggerItem>
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 break-inside-avoid">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-indigo-600" />
                    Basement Parking Revenue Summary
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Revenue: <strong className="text-emerald-700">{formatBDT(park.total_revenue_bdt)}</strong>
                  </span>
                </div>
              </StaggerItem>

              <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2.5 break-inside-avoid">
                <HoverCard className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Total Entries</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    <AnimatedNumber value={park.total_entries || 0} />
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200">
                  <span className="text-[11px] font-medium text-amber-800 block">Currently Parked</span>
                  <span className="text-base font-bold text-amber-950 tabular-nums mt-0.5 block">
                    <AnimatedNumber value={park.currently_parked || 0} />
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Exited / Lost</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {(park.exited_count || 0) + (park.lost_token_count || 0)}
                  </span>
                </HoverCard>
                <HoverCard className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
                  <span className="text-[11px] font-medium text-emerald-700 block">Tariff Revenue</span>
                  <span className="text-base font-bold text-emerald-800 tabular-nums mt-0.5 block">
                    <AnimatedNumber value={park.total_revenue_bdt || 0} formatter={(v) => formatBDT(v)} />
                  </span>
                </HoverCard>
              </div>

              <StaggerItem>
                <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 break-inside-avoid">
                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <div className="bg-slate-100 px-2.5 py-1.5 font-semibold uppercase text-[10px] text-slate-700">
                      By Vehicle Type
                    </div>
                    <table className="w-full border-collapse text-xs">
                      <tbody className="divide-y divide-slate-100">
                        {Object.entries(parkByType).map(([type, stats]) => (
                          <tr key={type} className="text-[11.5px]">
                            <td className="px-2.5 py-1.5 text-left font-semibold text-slate-800">{type}</td>
                            <td className="px-2.5 py-1.5 text-center text-slate-600 tabular-nums">
                              {stats.count} ({stats.parked_count} active)
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">
                              {formatBDT(stats.revenue_bdt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <div className="bg-slate-100 px-2.5 py-1.5 font-semibold uppercase text-[10px] text-slate-700">
                      By Basement Slot / Zone
                    </div>
                    {parkByZone.length === 0 ? (
                      <p className="p-3 text-[11px] text-slate-500 italic">No basement zone traffic logged.</p>
                    ) : (
                      <table className="w-full border-collapse text-xs">
                        <tbody className="divide-y divide-slate-100">
                          {parkByZone.slice(0, 6).map((z) => (
                            <tr key={z.zone} className="text-[11.5px]">
                              <td className="px-2.5 py-1.5 text-left font-semibold text-slate-800">{z.zone}</td>
                              <td className="px-2.5 py-1.5 text-center text-slate-600 tabular-nums">{z.count}</td>
                              <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">
                                {formatBDT(z.revenue_bdt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </StaggerItem>

              {parkingLogs.length > 0 && (
                <StaggerItem>
                  <div className="rounded-lg border border-slate-200 overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wider">
                          <th className="px-2.5 py-1.5 text-center">Token No</th>
                          <th className="px-2.5 py-1.5 text-left">Reg. Plate &amp; Type</th>
                          <th className="px-2.5 py-1.5 text-center">Slot</th>
                          <th className="px-2.5 py-1.5 text-center">Entry Time</th>
                          <th className="px-2.5 py-1.5 text-right">Fee (৳)</th>
                          <th className="px-2.5 py-1.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parkingLogs.slice(0, 40).map((log) => (
                          <tr key={log.id} className="text-[11px] leading-[1.35]">
                            <td className="px-2.5 py-1.5 text-center font-mono font-semibold whitespace-nowrap">
                              {log.token_no}
                            </td>
                            <td className="px-2.5 py-1.5 text-left">
                              <span className="font-mono font-semibold text-slate-900">{log.vehicle_reg_no}</span>
                              <span className="block text-[10px] text-slate-500">{log.vehicle_type}</span>
                            </td>
                            <td className="px-2.5 py-1.5 text-center whitespace-nowrap text-slate-700">
                              {log.basement_zone}
                            </td>
                            <td className="px-2.5 py-1.5 text-center whitespace-nowrap text-[11px] text-slate-600">
                              {formatDateTime(log.entry_time)}
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap font-bold text-slate-900">
                              {formatBDT(log.fee_bdt)}
                            </td>
                            <td className="px-2.5 py-1.5 text-center whitespace-nowrap font-semibold text-[10px] uppercase">
                              {log.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </StaggerItem>
              )}
            </StaggerGrid>
          )}

          {/* Corporate Signature Blocks & Page Footer */}
          <div className="pt-4 mt-3 border-t border-slate-300 space-y-4 break-inside-avoid">
            <div className="grid grid-cols-3 gap-4 text-center text-xs">
              <div className="pt-4 border-t border-slate-400">
                <p className="font-bold text-slate-900">Prepared By</p>
                <p className="text-[10px] text-slate-500">Accounts &amp; Operations Dept.</p>
              </div>
              <div className="pt-4 border-t border-slate-400">
                <p className="font-bold text-slate-900">Verified By</p>
                <p className="text-[10px] text-slate-500">Chief Accountant / Audit Officer</p>
              </div>
              <div className="pt-4 border-t border-slate-400">
                <p className="font-bold text-slate-900">Approved By &amp; Seal</p>
                <p className="text-[10px] text-slate-500">Executive Director, Total Office Center</p>
              </div>
            </div>

            <div className="pt-2 border-t border-dashed border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
              <span>Total Office Center Commercial ERP &bull;Dhaka Bangladesh</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
