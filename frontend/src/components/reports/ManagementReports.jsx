import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatBDT, formatDate, formatDateTime, formatNumber } from '../../utils/formatters';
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
} from 'lucide-react';
import ToastBanner from '../common/ToastBanner';

export default function ManagementReports() {
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [generatedAt, setGeneratedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Filters & Active Section
  const [activeScope, setActiveScope] = useState('all'); // 'all' | 'financial' | 'occupancy' | 'parking'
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

  const handlePrint = () => {
    window.print();
  };

  const fin = report?.financial_summary?.totals || {};
  const invoices = report?.financial_summary?.invoices || [];
  const occ = report?.occupancy_registry?.totals || {};
  const floorBreakdown = report?.occupancy_registry?.floor_breakdown || [];
  const activeLeases = report?.occupancy_registry?.active_leases || [];
  const park = report?.parking_summary?.totals || {};
  const parkByType = report?.parking_summary?.by_vehicle_type || {};
  const parkByZone = report?.parking_summary?.by_zone || [];
  const parkingLogs = report?.parking_summary?.logs || [];

  const periodLabel = filters.month
    ? `Month: ${report?.filters?.month_label || filters.month}`
    : filters.from_date || filters.to_date
    ? `Range: ${filters.from_date || 'Start'} to ${filters.to_date || 'Present'}`
    : 'All Recorded Periods';

  return (
    <div className="space-y-6">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Top Screen Controls Header (Hidden on Print) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200 print:hidden">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Executive Management Reports
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-400">
              Printable PDF
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Auditable financial collection statements, mall occupancy registry, and basement parking revenue reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchReport(filters)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-600 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={loading || !report}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Filters & Report Section Tabs (Hidden on Print) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4 print:hidden">
        {/* Report Section Scope Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-100">
          {[
            { id: 'all', label: 'Complete Consolidated Report', icon: FileSpreadsheet },
            { id: 'financial', label: '(a) Financial & Invoice Collection', icon: Banknote },
            { id: 'occupancy', label: '(b) Occupancy & Active Leases', icon: Layers },
            { id: 'parking', label: '(c) Basement Parking Revenue', icon: Car },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeScope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveScope(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-slate-900 text-amber-400 shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Date / Month Filter Form */}
        <form onSubmit={handleApplyFilters} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-600" />
              Filter by Month (YYYY-MM)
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
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold uppercase tracking-wider transition-all"
            >
              <Filter className="w-3.5 h-3.5" />
              Apply
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold inline-flex items-center gap-1"
              title="Reset Filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>

      {/* Printable Corporate Report Sheet */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-20 flex flex-col items-center justify-center text-slate-500">
          <RefreshCw className="w-8 h-8 animate-spin text-amber-500 mb-3" />
          <p className="text-xs font-bold uppercase tracking-wider">Compiling ERP Management Report...</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-8 print:border-none print:shadow-none print:p-0 print:rounded-none">
          {/* Official Corporate Report Header (Visible on Screen & Print) */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-5 border-b-2 border-slate-900">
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
                    Official Management & Financial Audit Report
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                Plot #12-14, Commercial District, Gulshan-2, Dhaka-1212, Bangladesh<br />
                BIN / VAT Reg: <strong>002847192-0101</strong> &bull; Trade License: <strong>TRAD/DNCC/028419/2026</strong>
              </p>
            </div>

            <div className="sm:text-right text-xs text-slate-700 space-y-1">
              <div className="inline-block px-2.5 py-0.5 rounded bg-slate-900 text-amber-400 font-bold text-[10px] uppercase tracking-wider">
                Currency: Bangladeshi Taka (BDT ৳)
              </div>
              <p><strong>Report Scope:</strong> {periodLabel}</p>
              <p><strong>Generated On:</strong> {formatDateTime(generatedAt)}</p>
              <p><strong>Prepared By:</strong> {user?.name || 'Authorized Officer'} ({user?.role})</p>
            </div>
          </div>

          {/* ================================================================ */}
          {/* (A) OVERALL FINANCIAL & INVOICE COLLECTION SUMMARY               */}
          {/* ================================================================ */}
          {(activeScope === 'all' || activeScope === 'financial') && (
            <section className="space-y-4 break-inside-avoid">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-base font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-emerald-600" />
                  (a) Overall Financial &amp; Invoice Collection Summary
                </h3>
                <span className="text-xs font-bold text-slate-500">
                  Collection Efficiency: <strong className="text-emerald-700">{fin.collection_rate_pct || 0}%</strong>
                </span>
              </div>

              {/* Financial Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Billed</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">
                    {formatBDT(fin.total_billed_bdt)}
                  </span>
                  <span className="text-[10px] text-slate-500">{fin.invoice_count || 0} Invoices</span>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Total Paid</span>
                  <span className="text-base font-black text-emerald-800 mt-0.5 block">
                    {formatBDT(fin.total_collected_bdt)}
                  </span>
                  <span className="text-[10px] text-emerald-700">{fin.paid_count || 0} Settled</span>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
                  <span className="text-[10px] font-bold uppercase text-rose-700 block">Total Due</span>
                  <span className="text-base font-black text-rose-800 mt-0.5 block">
                    {formatBDT(fin.total_due_bdt)}
                  </span>
                  <span className="text-[10px] text-rose-700">
                    {(fin.unpaid_count || 0) + (fin.overdue_count || 0)} Pending/Overdue
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                  <span className="text-[10px] font-bold uppercase text-amber-800 block">Total VAT (BDT)</span>
                  <span className="text-base font-black text-amber-900 mt-0.5 block">
                    {formatBDT(fin.total_vat_bdt)}
                  </span>
                  <span className="text-[10px] text-amber-800">Statutory Commercial Tax</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">CAM + Electricity</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">
                    {formatBDT((fin.total_cam_bdt || 0) + (fin.total_electricity_bdt || 0))}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Rent: {formatBDT(fin.total_rent_bdt)}
                  </span>
                </div>
              </div>

              {/* Financial Itemized Table */}
              {invoices.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4 text-center bg-slate-50 rounded-xl border border-slate-200">
                  No commercial invoices recorded for the selected period.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-3">Invoice No</th>
                        <th className="py-2.5 px-3">Unit / Tenant</th>
                        <th className="py-2.5 px-3">Month</th>
                        <th className="py-2.5 px-3 text-right">Rent (৳)</th>
                        <th className="py-2.5 px-3 text-right">CAM (৳)</th>
                        <th className="py-2.5 px-3 text-right">Elec. (৳)</th>
                        <th className="py-2.5 px-3 text-right">VAT (৳)</th>
                        <th className="py-2.5 px-3 text-right">Total (৳)</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="py-2 px-3 font-mono font-bold text-slate-900">{inv.invoice_no}</td>
                          <td className="py-2 px-3">
                            <span className="font-bold text-slate-800">Unit {inv.unit?.unit_no || 'N/A'}</span>
                            <span className="block text-[10px] text-slate-500">
                              {inv.lease?.company_or_shop_name || 'N/A'}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-700">{inv.billing_month}</td>
                          <td className="py-2 px-3 text-right">{formatBDT(inv.rent_amount)}</td>
                          <td className="py-2 px-3 text-right">{formatBDT(inv.cam_charge)}</td>
                          <td className="py-2 px-3 text-right">{formatBDT(inv.electricity_bill)}</td>
                          <td className="py-2 px-3 text-right">{formatBDT(inv.vat_amount)}</td>
                          <td className="py-2 px-3 text-right font-black text-slate-900">
                            {formatBDT(inv.total_payable_bdt)}
                          </td>
                          <td className="py-2 px-3 text-center font-bold uppercase text-[10px]">{inv.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================================================================ */}
          {/* (B) MALL SPACE OCCUPANCY & ACTIVE LEASE REGISTRY                 */}
          {/* ================================================================ */}
          {(activeScope === 'all' || activeScope === 'occupancy') && (
            <section className="space-y-4 break-inside-avoid pt-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-base font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-600" />
                  (b) Mall Space Occupancy &amp; Active Lease Registry
                </h3>
                <span className="text-xs font-bold text-slate-500">
                  Occupancy Rate: <strong className="text-slate-900">{occ.occupancy_rate_pct || 0}%</strong>
                </span>
              </div>

              {/* Occupancy Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Space Units</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">
                    {occ.occupied_units || 0} / {occ.total_units || 0} Occupied
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {occ.vacant_units || 0} Vacant &bull; {occ.maintenance_units || 0} Maint.
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Floor Area Leased</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">
                    {formatNumber(occ.occupied_sqft)} Sq. Ft.
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Total: {formatNumber(occ.total_sqft)} Sq. Ft.
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                  <span className="text-[10px] font-bold uppercase text-amber-800 block">Security Deposits Held</span>
                  <span className="text-base font-black text-amber-950 mt-0.5 block">
                    {formatBDT(occ.total_security_deposits_bdt)}
                  </span>
                  <span className="text-[10px] text-amber-800">
                    Advance Rent: {formatBDT(occ.total_advance_rent_bdt)}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Contracted Monthly Roll</span>
                  <span className="text-base font-black text-emerald-800 mt-0.5 block">
                    {formatBDT((occ.monthly_contracted_rent_bdt || 0) + (occ.monthly_contracted_cam_bdt || 0))}
                  </span>
                  <span className="text-[10px] text-emerald-700">
                    {occ.active_leases_count || 0} Active Contracts
                  </span>
                </div>
              </div>

              {/* Floor Breakdown Table */}
              {floorBreakdown.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-2 px-3">Floor / Block</th>
                        <th className="py-2 px-3">Zone Type</th>
                        <th className="py-2 px-3 text-right">Units (Occ/Total)</th>
                        <th className="py-2 px-3 text-right">Sq. Ft. (Occ/Total)</th>
                        <th className="py-2 px-3 text-right">Occupancy %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {floorBreakdown.map((fl) => (
                        <tr key={fl.id}>
                          <td className="py-2 px-3 font-bold text-slate-900">
                            {fl.level_name} ({fl.block_code})
                          </td>
                          <td className="py-2 px-3 text-slate-600">{fl.zone_type}</td>
                          <td className="py-2 px-3 text-right">
                            {fl.occupied_units} / {fl.total_units}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {formatNumber(fl.occupied_sqft)} / {formatNumber(fl.total_sqft)}
                          </td>
                          <td className="py-2 px-3 text-right font-bold">{fl.occupancy_rate_pct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Active Lease Registry Table */}
              {activeLeases.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4 text-center bg-slate-50 rounded-xl border border-slate-200">
                  No active commercial leases currently on record.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-3">Agreement No</th>
                        <th className="py-2.5 px-3">Unit / Floor</th>
                        <th className="py-2.5 px-3">Tenant / Business</th>
                        <th className="py-2.5 px-3">e-TIN / Trade Lic.</th>
                        <th className="py-2.5 px-3 text-right">Area (Sq. Ft.)</th>
                        <th className="py-2.5 px-3 text-right">Deposit (৳)</th>
                        <th className="py-2.5 px-3">Tenure</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeLeases.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2 px-3 font-mono font-bold text-slate-900">{l.agreement_no}</td>
                          <td className="py-2 px-3">
                            <span className="font-bold">Unit {l.unit?.unit_no || 'N/A'}</span>
                            <span className="block text-[10px] text-slate-500">{l.unit?.floor?.level_name}</span>
                          </td>
                          <td className="py-2 px-3">
                            <span className="font-bold text-slate-900">{l.company_or_shop_name}</span>
                            <span className="block text-[10px] text-slate-500">{l.proprietor_name}</span>
                          </td>
                          <td className="py-2 px-3 font-mono text-[10px]">
                            <div>TIN: {l.tin_no}</div>
                            <div className="text-slate-500">{l.trade_license_no}</div>
                          </td>
                          <td className="py-2 px-3 text-right">{formatNumber(l.unit?.size_sqft)}</td>
                          <td className="py-2 px-3 text-right font-bold">{formatBDT(l.security_deposit_bdt)}</td>
                          <td className="py-2 px-3 text-[10px]">
                            {formatDate(l.start_date)} → {formatDate(l.end_date)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================================================================ */}
          {/* (C) BASEMENT PARKING REVENUE SUMMARY                             */}
          {/* ================================================================ */}
          {(activeScope === 'all' || activeScope === 'parking') && (
            <section className="space-y-4 break-inside-avoid pt-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-base font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                  <Car className="w-4 h-4 text-indigo-600" />
                  (c) Basement Parking Revenue Summary
                </h3>
                <span className="text-xs font-bold text-slate-500">
                  Total Revenue: <strong className="text-emerald-700">{formatBDT(park.total_revenue_bdt)}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Entries</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">
                    {park.total_entries || 0}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                  <span className="text-[10px] font-bold uppercase text-amber-800 block">Currently Parked</span>
                  <span className="text-base font-black text-amber-950 mt-0.5 block">
                    {park.currently_parked || 0}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Exited Vehicles</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">
                    {park.exited_count || 0}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
                  <span className="text-[10px] font-bold uppercase text-rose-700 block">Lost Tokens</span>
                  <span className="text-base font-black text-rose-800 mt-0.5 block">
                    {park.lost_token_count || 0}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Tariff Revenue</span>
                  <span className="text-base font-black text-emerald-800 mt-0.5 block">
                    {formatBDT(park.total_revenue_bdt)}
                  </span>
                </div>
              </div>

              {/* Breakdown by Vehicle Type & Zone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-100 px-3 py-2 font-bold uppercase text-[10px] text-slate-700">
                    Revenue by Vehicle Classification
                  </div>
                  <table className="w-full text-left border-collapse">
                    <tbody className="divide-y divide-slate-100">
                      {Object.entries(parkByType).map(([type, stats]) => (
                        <tr key={type}>
                          <td className="py-2 px-3 font-bold text-slate-800">{type}</td>
                          <td className="py-2 px-3 text-slate-600">{stats.count} Entries ({stats.parked_count} Active)</td>
                          <td className="py-2 px-3 text-right font-black text-slate-900">
                            {formatBDT(stats.revenue_bdt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-100 px-3 py-2 font-bold uppercase text-[10px] text-slate-700">
                    Activity by Basement Zone
                  </div>
                  {parkByZone.length === 0 ? (
                    <p className="p-3 text-slate-500 italic">No basement zone traffic logged.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <tbody className="divide-y divide-slate-100">
                        {parkByZone.map((z) => (
                          <tr key={z.zone}>
                            <td className="py-2 px-3 font-bold text-slate-800">{z.zone}</td>
                            <td className="py-2 px-3 text-slate-600">{z.count} Entries</td>
                            <td className="py-2 px-3 text-right font-black text-slate-900">
                              {formatBDT(z.revenue_bdt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {parkingLogs.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-2 px-3">Token No</th>
                        <th className="py-2 px-3">Reg. Plate</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Zone</th>
                        <th className="py-2 px-3">Entry</th>
                        <th className="py-2 px-3">Exit</th>
                        <th className="py-2 px-3 text-right">Fee (৳)</th>
                        <th className="py-2 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parkingLogs.slice(0, 50).map((log) => (
                        <tr key={log.id}>
                          <td className="py-2 px-3 font-mono font-bold">{log.token_no}</td>
                          <td className="py-2 px-3 font-mono">{log.vehicle_reg_no}</td>
                          <td className="py-2 px-3">{log.vehicle_type}</td>
                          <td className="py-2 px-3">{log.basement_zone}</td>
                          <td className="py-2 px-3 text-[10px]">{formatDateTime(log.entry_time)}</td>
                          <td className="py-2 px-3 text-[10px]">{log.exit_time ? formatDateTime(log.exit_time) : '—'}</td>
                          <td className="py-2 px-3 text-right font-bold">{formatBDT(log.fee_bdt)}</td>
                          <td className="py-2 px-3 text-center text-[10px] font-bold">{log.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Corporate Signature Blocks */}
          <div className="pt-10 mt-6 border-t border-slate-300 grid grid-cols-3 gap-8 text-center text-xs break-inside-avoid">
            <div className="pt-6 border-t border-slate-400">
              <p className="font-bold text-slate-900">Prepared By</p>
              <p className="text-[10px] text-slate-500">Accounts &amp; Operations Dept.</p>
            </div>
            <div className="pt-6 border-t border-slate-400">
              <p className="font-bold text-slate-900">Verified By</p>
              <p className="text-[10px] text-slate-500">Chief Accountant / Audit Officer</p>
            </div>
            <div className="pt-6 border-t border-slate-400">
              <p className="font-bold text-slate-900">Approved By &amp; Seal</p>
              <p className="text-[10px] text-slate-500">Executive Director, Total Office Center</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
