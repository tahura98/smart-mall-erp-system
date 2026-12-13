import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { formatBDT } from '../../utils/formatters';
import {
  Building2,
  TrendingUp,
  Banknote,
  AlertCircle,
  Wrench,
  Layers,
  ArrowUpRight,
  FileText,
  RefreshCw,
  Plus,
  CheckCircle2,
  FileSpreadsheet,
  Calendar,
  ShieldCheck,
  Car,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import RecentAlertsWidget from '../../components/common/RecentAlertsWidget';
import {
  StaggerGrid,
  HoverCard,
  AnimatedNumber,
} from '../../components/common/MotionPrimitives';
import { EASE_SMOOTH, GENTLE_SPRING } from '../../utils/motionConfig';

export default function AdminOverview({ onNavigate, onSelectInvoice }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  const [stats, setStats] = useState(null);
  const [floors, setFloors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const requests = [
        api.get('/dashboard/stats'),
        api.get('/floors'),
        api.get('/notifications'),
      ];
      if (isSuperAdmin) {
        requests.push(api.get('/audit-logs?limit=8'));
      }

      const [statsRes, floorsRes, notifRes, auditRes] = await Promise.allSettled(requests);

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value.data?.data || null);
      } else {
        setError('Unable to load live dashboard metrics from the ERP server.');
      }
      if (floorsRes.status === 'fulfilled') {
        setFloors(floorsRes.value.data?.floors || []);
      }
      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value.data?.notifications || []);
      }
      if (auditRes && auditRes.status === 'fulfilled') {
        setAuditLogs(auditRes.value.data?.audit_logs?.data || []);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Unable to load live dashboard metrics from the ERP server.');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleAlertNavigate = async (notif) => {
    if (!notif.is_read) {
      try {
        await api.patch(`/notifications/${notif.id}/read`);
        window.dispatchEvent(new CustomEvent('toc:notifications-refresh'));
      } catch {
        // Ignore silent failure
      }
    }
    const raw = String(notif.action_url || '').replace(/^\//, '').toLowerCase();
    if (raw.includes('billing') || raw.includes('invoice')) return onNavigate('billing');
    if (raw.includes('maint') || raw.includes('ticket')) return onNavigate('maintenance');
    if (raw.includes('lease')) return onNavigate('leases');
    if (raw.includes('dir') || raw.includes('unit')) return onNavigate('directory');
    if (raw.includes('park')) return onNavigate('parking');
    return onNavigate('overview');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-amber-500 mb-3" />
        <p className="text-sm font-semibold tracking-wide uppercase">
          Loading Total Office Center Metrics...
        </p>
      </div>
    );
  }

  const prop = stats?.property || {};
  const fin = stats?.financials_bdt || {};
  const leases = stats?.leases || {};
  const parking = stats?.parking || {};
  const facility = stats?.facility || {};
  const recentInvoices = stats?.recent_invoices || [];
  const recentTickets = stats?.recent_tickets || [];

  const totalBilled = Number(fin.total_billed) || 0;
  const totalCollected = Number(fin.total_collected) || 0;
  const totalUnpaid = Number(fin.total_unpaid) || 0;
  const totalOverdue = Number(fin.total_overdue) || 0;
  const totalReceivables = totalUnpaid + totalOverdue;

  const collectionRatePct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 1000) / 10 : 0;
  const paidBarPct = totalBilled > 0 ? Math.min(100, (totalCollected / totalBilled) * 100) : 0;
  const unpaidBarPct = totalBilled > 0 ? Math.min(100 - paidBarPct, (totalUnpaid / totalBilled) * 100) : 0;
  const overdueBarPct = totalBilled > 0 ? Math.max(0, 100 - paidBarPct - unpaidBarPct) : 0;

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Executive Welcome & Live Operations Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: EASE_SMOOTH }}
        className="bg-slate-900 text-white rounded-2xl p-6 sm:p-7 border border-slate-800 shadow-xl relative overflow-hidden print:hidden"
      >
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-extrabold uppercase tracking-widest">
                <ShieldCheck className="w-3 h-3" />
                {isSuperAdmin ? 'Super Admin Command Center' : 'Accounts & Finance Control'}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                {todayFormatted}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Welcome back, {user?.name || 'Administrator'}
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
           
          </div>
        </div>
      </motion.div>

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 5 Primary Executive KPI Cards */}
      <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Space Occupancy
            </span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              <AnimatedNumber
                value={prop.occupancy_rate_percentage || 0}
                formatter={(v) => `${v.toFixed(1)}%`}
              />
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {prop.total_units || 0} Units
            </span>
          </div>
          <div className="mt-2.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-2">
            <span>{prop.occupied_units || 0} Occupied</span>
            <span className="text-amber-600 font-semibold">{prop.vacant_units || 0} Vacant</span>
          </div>
        </HoverCard>

        <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Collected (BDT)
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-emerald-600 tracking-tight">
            <AnimatedNumber value={totalCollected} formatter={(v) => formatBDT(v)} />
          </div>
          <div className="mt-2.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-2">
            <span>Rate:</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {collectionRatePct}% Collected
            </span>
          </div>
        </HoverCard>

        <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Receivables Due
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-rose-600 tracking-tight">
            <AnimatedNumber value={totalReceivables} formatter={(v) => formatBDT(v)} />
          </div>
          <div className="mt-2.5 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-100 pt-2">
            <span>Unpaid: {formatBDT(totalUnpaid)}</span>
            <span className="text-rose-600 font-bold">Overdue: {formatBDT(totalOverdue)}</span>
          </div>
        </HoverCard>

        <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Deposits &amp; Leases
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-amber-700 tracking-tight">
            <AnimatedNumber value={fin.total_security_deposits || 0} formatter={(v) => formatBDT(v)} />
          </div>
          <div className="mt-2.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-2">
            <span>Contracts</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              {leases.active_leases || 0} Active
            </span>
          </div>
        </HoverCard>

        <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Facility &amp; Parking
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              <AnimatedNumber value={facility.open_tickets || 0} />
            </div>
            <span className="text-xs font-semibold text-slate-500">Open Tickets</span>
          </div>
          <div className="mt-2.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-2">
            <span className="text-rose-600 font-bold">{facility.urgent_tickets || 0} Urgent</span>
            <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
              <Car className="w-3 h-3" /> {parking.currently_parked || 0} Parked
            </span>
          </div>
        </HoverCard>
      </StaggerGrid>

      {/* Revenue Collection Breakdown Bar + Floor-wise Occupancy Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Visual Billing Collection Spectrum */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Revenue Collection Health
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Paid vs. Unpaid &amp; Overdue receivables ratio
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black">
              {collectionRatePct}%
            </span>
          </div>

          <div className="space-y-2">
            <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${paidBarPct}%` }}
                transition={{ duration: 0.85, ease: EASE_SMOOTH }}
                className="h-full bg-emerald-500"
                title={`Paid: ${formatBDT(totalCollected)}`}
              />
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${unpaidBarPct}%` }}
                transition={{ duration: 0.85, delay: 0.08, ease: EASE_SMOOTH }}
                className="h-full bg-amber-400"
                title={`Unpaid: ${formatBDT(totalUnpaid)}`}
              />
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overdueBarPct}%` }}
                transition={{ duration: 0.85, delay: 0.14, ease: EASE_SMOOTH }}
                className="h-full bg-rose-500"
                title={`Overdue: ${formatBDT(totalOverdue)}`}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Total Billed: {formatBDT(totalBilled)}</span>
              <span>Pending: {formatBDT(totalReceivables)}</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <span className="flex items-center gap-2 font-bold text-emerald-900">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Paid &amp; Verified
              </span>
              <span className="font-black text-emerald-800">{formatBDT(totalCollected)}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
              <span className="flex items-center gap-2 font-bold text-amber-900">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Unpaid (Within Terms)
              </span>
              <span className="font-black text-amber-800">{formatBDT(totalUnpaid)}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/70 border border-rose-100">
              <span className="flex items-center gap-2 font-bold text-rose-900">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Overdue Arrears
              </span>
              <span className="font-black text-rose-800">{formatBDT(totalOverdue)}</span>
            </div>
          </div>
        </div>

        {/* Floor-wise Occupancy & Distribution Section */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-500" />
                Floor-Wise Space Utilization &amp; Occupancy Spectrum
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live capacity breakdown per architectural level and zoning block.
              </p>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('directory')}
              className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1 hover:underline"
            >
              Manage Floors <ArrowUpRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {floors.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No Floors Registered Yet"
              description="Initialize your commercial complex floors (e.g. Ground Floor, 1st Floor) to view live occupancy charts."
              actionText="Add First Floor"
              onAction={() => onNavigate('directory')}
            />
          ) : (
            <StaggerGrid className="space-y-3.5">
              {floors.map((fl) => {
                const totalUnits = Number(fl.units_count || 0);
                const occupied = Number(fl.occupied_units_count || 0);
                const rate = totalUnits > 0 ? Math.round((occupied / totalUnits) * 100) : 0;

                return (
                  <HoverCard key={fl.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{fl.level_name}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200/70 text-slate-700">
                          {fl.zone_type}
                        </span>
                        {fl.block_code && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            {fl.block_code}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
                        <span>{occupied} / {totalUnits} Occupied</span>
                        <span className="text-slate-900 font-black">{rate}%</span>
                      </div>
                    </div>

                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden flex">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${rate}%` }}
                        transition={{ duration: 0.85, ease: EASE_SMOOTH }}
                        className={`h-full rounded-full ${
                          rate >= 80 ? 'bg-emerald-500' : rate >= 50 ? 'bg-amber-500' : 'bg-slate-400'
                        }`}
                      />
                    </div>
                  </HoverCard>
                );
              })}
            </StaggerGrid>
          )}
        </div>
      </div>

      {/* Grid: Recent Activity & Alerts + Recent Invoices + Recent Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <RecentAlertsWidget
          notifications={notifications}
          auditLogs={isSuperAdmin ? auditLogs : []}
          onSelectNotification={handleAlertNavigate}
          onViewAllAudit={isSuperAdmin ? () => onNavigate('audit-logs') : undefined}
        />

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-500" />
                Recent Invoices
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest commercial billing statements.</p>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('billing')}
              className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1 hover:underline"
            >
              All <ArrowUpRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {recentInvoices.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No Invoices Issued"
              description="No monthly utility and commercial rent bills generated yet."
              actionText="Generate First Bill"
              onAction={() => onNavigate('billing')}
            />
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden">
              {recentInvoices.map((inv) => (
                <motion.div
                  key={inv.id}
                  whileHover={{ x: 2 }}
                  transition={{ duration: 0.15 }}
                  className="py-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-slate-900 block truncate">{inv.invoice_no}</span>
                    <span className="text-slate-500 text-[11px] block truncate">
                      Unit {inv.unit?.unit_no || 'N/A'} &bull; {inv.billing_month}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-slate-900">{formatBDT(inv.total_payable_bdt)}</div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        inv.status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inv.status === 'Overdue'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onSelectInvoice(inv)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
                    title="Print Receipt"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </motion.button>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Wrench className="w-4 h-4 text-sky-500" />
                Maintenance Desk
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Central AC, lift, and electrical requests.</p>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('maintenance')}
              className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 hover:underline"
            >
              All <ArrowUpRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {recentTickets.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title="All Facilities Operational"
              description="Zero maintenance or breakdown tickets reported across the complex."
              actionText="View Maintenance Desk"
              onAction={() => onNavigate('maintenance')}
            />
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden">
              {recentTickets.map((tkt) => (
                <motion.div
                  key={tkt.id}
                  whileHover={{ x: 2 }}
                  transition={{ duration: 0.15 }}
                  className="py-3 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-bold text-slate-900">{tkt.ticket_no}</span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {tkt.issue_category}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] line-clamp-1 mt-0.5">{tkt.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        tkt.priority === 'Urgent'
                          ? 'bg-rose-100 text-rose-800'
                          : tkt.priority === 'High'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {tkt.priority}
                    </span>
                    <div className="text-[10px] text-slate-400 mt-0.5">{tkt.status}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
