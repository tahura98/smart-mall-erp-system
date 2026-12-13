import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../../components/common/Header';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import {
  formatBDT,
  formatDate,
  formatDateTime,
  formatPaymentMethod,
} from '../../utils/formatters';
import { extractApiErrors } from '../../utils/validators';
import {
  Building2,
  FileText,
  Wrench,
  Printer,
  Plus,
  X,
  ShieldCheck,
  FileCheck,
  CreditCard,
  Eye,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ToastBanner from '../../components/common/ToastBanner';
import RecentAlertsWidget from '../../components/common/RecentAlertsWidget';
import InvoicePrintModal from '../../components/common/InvoicePrintModal';
import LeaseAgreementModal from '../../components/agreements/LeaseAgreementModal';
import TenantOnlinePayModal from '../../components/billing/TenantOnlinePayModal';
import PaymentProofModal from '../../components/billing/PaymentProofModal';
import {
  PageTransition,
  StaggerGrid,
  HoverCard,
  AnimatedNumber,
  MotionModal,
  AnimatedTabs,
} from '../../components/common/MotionPrimitives';
import { EASE_SMOOTH, GENTLE_SPRING, TABLE_FADE } from '../../utils/motionConfig';

export default function TenantDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('unit');

  const [dashboardData, setDashboardData] = useState(null);
  const [leases, setLeases] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [invoiceFilter, setInvoiceFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [activePrintInvoice, setActivePrintInvoice] = useState(null);
  const [activeAgreementLease, setActiveAgreementLease] = useState(null);
  const [onlinePayInvoice, setOnlinePayInvoice] = useState(null);
  const [proofInvoice, setProofInvoice] = useState(null);

  const [showTicketModal, setShowTicketModal] = useState(false);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [ticketErrors, setTicketErrors] = useState({});
  const [ticketForm, setTicketForm] = useState({
    unit_id: '',
    issue_category: 'Central AC',
    priority: 'Medium',
    description: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dashRes, leasesRes, invRes, tktRes, notifRes] = await Promise.allSettled([
        api.get('/dashboard/stats'),
        api.get('/leases'),
        api.get('/invoices'),
        api.get('/maintenance/tickets'),
        api.get('/notifications'),
      ]);
      if (dashRes.status === 'fulfilled') setDashboardData(dashRes.value.data?.data || null);
      if (leasesRes.status === 'fulfilled') {
        setLeases(leasesRes.value.data?.leases?.data || leasesRes.value.data?.leases || []);
      }
      if (invRes.status === 'fulfilled') {
        setInvoices(invRes.value.data?.invoices?.data || invRes.value.data?.invoices || []);
      }
      if (tktRes.status === 'fulfilled') {
        setTickets(tktRes.value.data?.tickets?.data || tktRes.value.data?.tickets || []);
      }
      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value.data?.notifications || []);
      }
    } catch (err) {
      console.error(err);
      notify('error', 'Could not load tenant account records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const notify = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4500);
  };

  const activeLeases = dashboardData?.active_units || [];
  const primaryLease = activeLeases[0] || leases[0] || null;
  const totalDue = dashboardData?.total_due_bdt || 0;

  const handleOpenTicketModal = () => {
    setTicketErrors({});
    setTicketForm({
      unit_id: primaryLease?.unit_id || '',
      issue_category: 'Central AC',
      priority: 'Medium',
      description: '',
    });
    setShowTicketModal(true);
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!ticketForm.description.trim() || ticketForm.description.trim().length < 5) {
      errs.description = 'Please enter at least 5 characters describing the issue.';
    }
    if (Object.keys(errs).length > 0) {
      setTicketErrors(errs);
      return;
    }

    setSubmittingTicket(true);
    try {
      const res = await api.post('/maintenance/tickets', ticketForm);
      notify('success', `Ticket ${res.data?.ticket?.ticket_no} submitted to facility engineers.`);
      setShowTicketModal(false);
      fetchData();
      setActiveTab('tickets');
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Failed to submit maintenance ticket.');
      setTicketErrors(fieldErrors);
      notify('error', message);
    } finally {
      setSubmittingTicket(false);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (!invoiceFilter) return true;
    if (invoiceFilter === 'Unpaid') return inv.status === 'Unpaid' || inv.status === 'Overdue';
    return inv.status === invoiceFilter;
  });

  const paidInvoicesCount = invoices.filter((i) => i.status === 'Paid').length;
  const unpaidInvoicesCount = invoices.filter((i) => i.status !== 'Paid').length;

  const navItems = [
    { id: 'unit', label: 'My Unit & Lease Agreement', icon: Building2 },
    { id: 'invoices', label: `Invoices & Online Pay (${invoices.length})`, icon: FileText },
    { id: 'tickets', label: `Maintenance Desk (${tickets.length})`, icon: Wrench },
  ];

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const totalBilledTenant = invoices.reduce((sum, i) => sum + (Number(i.total_payable_bdt) || 0), 0);
  const totalPaidTenant = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((sum, i) => sum + (Number(i.total_payable_bdt) || 0), 0);
  const settlementPct = totalBilledTenant > 0 ? Math.min(100, Math.round((totalPaidTenant / totalBilledTenant) * 100)) : 100;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <div className="print:hidden">
        <Header currentSection="tenant" onNavigate={setActiveTab} />
      </div>

      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col gap-6 print:hidden">
        {/* Tenant Welcome & Live Operations Banner */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE_SMOOTH }}
          className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-xl relative overflow-hidden"
        >
          <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[10px] font-extrabold uppercase tracking-widest">
                  Commercial Tenant Portal
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  {todayFormatted}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {primaryLease?.company_or_shop_name || user?.name || 'Valued Commercial Tenant'}
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                Signed in as <strong className="text-slate-200">{user?.name}</strong> &bull; Unit {primaryLease?.unit?.unit_no || 'Assigned Commercial Space'} &bull; Agreement #{primaryLease?.agreement_no || 'TOC-CONFIRMED'}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {unpaidInvoicesCount > 0 && (
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => setActiveTab('invoices')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-md"
                  >
                    <CreditCard className="w-4 h-4" />
                    Pay {unpaidInvoicesCount} Due Bill{unpaidInvoicesCount > 1 ? 's' : ''} Online
                  </motion.button>
                )}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleOpenTicketModal}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 font-bold text-xs uppercase tracking-wider transition-all"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  Raise Ticket
                </motion.button>
                {primaryLease && (
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => setActiveAgreementLease(primaryLease)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-all shadow-md"
                  >
                    <Printer className="w-4 h-4" />
                    View / Print Agreement
                  </motion.button>
                )}
              </div>
            </div>

            <div>
              
            
              <div className="mt-2 w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                 
                />
              </div>
              
            </div>
          </div>
        </motion.div>

        {/* Executive Sidebar + Workspace Body */}
        <div className="flex flex-col lg:flex-row gap-6 flex-1">
          <aside className="lg:w-64 shrink-0">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-sm lg:sticky lg:top-24 space-y-3">
              <div className="hidden lg:block px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                Tenant Self-Service
              </div>
              <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      whileTap={{ scale: 0.98 }}
                      transition={GENTLE_SPRING}
                      onClick={() => setActiveTab(item.id)}
                      className={`relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors duration-200 whitespace-nowrap text-left ${
                        isActive
                          ? 'text-amber-400'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeNavPill"
                          transition={GENTLE_SPRING}
                          className="absolute inset-0 bg-slate-900 rounded-xl shadow-md shadow-slate-900/15"
                        />
                      )}
                      <Icon className={`relative z-10 w-4 h-4 shrink-0 transition-colors duration-200 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                      <span className="relative z-10 transition-colors duration-200">{item.label}</span>
                    </motion.button>
                  );
                })}
              </nav>
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              {activeTab === 'unit' && (
                <PageTransition key="tenant-unit" className="space-y-6">
                  {loading ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-xs text-slate-500 font-bold uppercase tracking-wider">
                      Loading Commercial Lease &amp; Space Specs...
                    </div>
                  ) : !primaryLease ? (
                    <EmptyState
                      icon={Building2}
                      title="No Active Tenancy Lease Associated"
                      description="Your account is not currently bound to an active demised space in Total Office Center. Please contact complex management."
                    />
                  ) : (
                    <>
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                                Demised Space Specifications
                              </h3>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Architectural zoning, floor area, and monthly lease schedule.
                              </p>
                            </div>
                            
                          </div>

                          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <HoverCard className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                                Assigned Unit &amp; Type
                              </span>
                              <p className="text-lg font-black text-slate-900">
                                Unit {primaryLease.unit?.unit_no}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {primaryLease.unit?.unit_type} &bull; {primaryLease.unit?.floor?.level_name} ({primaryLease.unit?.floor?.zone_type})
                              </p>
                            </HoverCard>

                            <HoverCard className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                                Floor Area &amp; CAM Rate
                              </span>
                              <p className="text-lg font-black text-slate-900">
                                {Number(primaryLease.unit?.size_sqft || 0).toLocaleString()} Sq. Ft.
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                CAM Rate: ৳{primaryLease.unit?.cam_rate_per_sqft ?? 15}/sqft/month
                              </p>
                            </HoverCard>

                            <HoverCard className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                                Base Monthly Rent
                              </span>
                              <p className="text-lg font-black text-slate-900">
                                {formatBDT(primaryLease.unit?.base_rent_bdt)}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">Excludes CAM &amp; sub-meter electricity</p>
                            </HoverCard>

                            <HoverCard className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                                Security Deposit Held
                              </span>
                              <p className="text-lg font-black text-amber-800">
                                {formatBDT(primaryLease.security_deposit_bdt)}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Advance Rent: {formatBDT(primaryLease.advance_rent_bdt)}
                              </p>
                            </HoverCard>
                          </StaggerGrid>

                          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              Bangladeshi Commercial Compliance
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-800">
                              <div>
                                <span className="text-slate-500">Trade License No:</span>
                                <p className="font-mono font-bold">{primaryLease.trade_license_no}</p>
                              </div>
                              <div>
                                <span className="text-slate-500">12-Digit e-TIN:</span>
                                <p className="font-mono font-bold">{primaryLease.tin_no}</p>
                              </div>
                              <div>
                                <span className="text-slate-500">Registered Phone:</span>
                                <p className="font-mono font-bold">{primaryLease.phone_bd}</p>
                              </div>
                              <div>
                                <span className="text-slate-500">Contract Tenure:</span>
                                <p className="font-bold">
                                  {formatDate(primaryLease.start_date)} → {formatDate(primaryLease.end_date)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                            <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                              <TrendingUp className="w-5 h-5 text-emerald-600" />
                              Billing Settlement &amp; Channels
                            </h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              Settlement Rate: <strong className="text-emerald-700">{settlementPct}%</strong> ({paidInvoicesCount} of {invoices.length} statements paid).
                            </p>

                            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2 text-xs text-amber-950">
                              <span className="font-bold block">Accepted Payment Channels:</span>
                              <ul className="space-y-1 list-disc list-inside">
                                <li><strong>Online MFS:</strong> bKash / Nagad Merchant # 01700-000000</li>
                                <li><strong>Bank Transfer (BEFTN / NPSB):</strong> Prime Bank Ltd, Gulshan Branch</li>
                                <li><strong>Accounts Counter:</strong> Cash or Cheque at Level 2 Accounts Office</li>
                              </ul>
                            </div>

                            <motion.button
                              whileTap={{ scale: 0.97 }}
                              onClick={handleOpenTicketModal}
                              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                            >
                              <Wrench className="w-4 h-4" />
                              Report Maintenance Issue
                            </motion.button>
                          </div>

                          <RecentAlertsWidget
                            title="My Recent Alerts"
                            notifications={notifications}
                            onSelectNotification={(n) => {
                              const raw = String(n.action_url || '').toLowerCase();
                              if (raw.includes('invoice') || raw.includes('billing')) setActiveTab('invoices');
                              else if (raw.includes('ticket') || raw.includes('maint')) setActiveTab('tickets');
                              else setActiveTab('unit');
                            }}
                          />
                        </div>
                      </div>

                      {leases.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                          <div className="px-6 py-4 border-b border-slate-200">
                            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                              My Commercial Lease Agreements ({leases.length})
                            </h3>
                            <p className="text-[11px] text-slate-500">
                              Official executed contracts associated with your tenant account.
                            </p>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider">
                                  <th className="py-3 px-4">Agreement No</th>
                                  <th className="py-3 px-4">Unit &amp; Floor</th>
                                  <th className="py-3 px-4">e-TIN / Trade License</th>
                                  <th className="py-3 px-4">Tenure</th>
                                  <th className="py-3 px-4 text-center">Status</th>
                                  <th className="py-3 px-4 text-right">Official Document</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {leases.map((l) => (
                                  <tr
                                    key={l.id}
                                    className="hover:bg-slate-50/90 transition-colors duration-150"
                                  >
                                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                                      {l.agreement_no}
                                    </td>
                                    <td className="py-3 px-4">
                                      <span className="font-bold text-slate-800">Unit {l.unit?.unit_no}</span>
                                      <span className="block text-[10px] text-slate-500">
                                        {l.unit?.floor?.level_name} &bull; {l.unit?.size_sqft} sqft
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 font-mono text-[11px]">
                                      <div>e-TIN: {l.tin_no}</div>
                                      <div className="text-slate-500">{l.trade_license_no}</div>
                                    </td>
                                    <td className="py-3 px-4 text-[11px]">
                                      {formatDate(l.start_date)} → {formatDate(l.end_date)}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                                        {l.status}
                                      </span>
                                    </td>
                                      <td className="py-3 px-4 text-right">
                                        <motion.button
                                          whileTap={{ scale: 0.97 }}
                                          type="button"
                                          onClick={() => setActiveAgreementLease(l)}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-[11px] transition-all shadow-sm"
                                        >
                                          <Printer className="w-3.5 h-3.5" />
                                          View / Print Agreement
                                        </motion.button>
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </PageTransition>
              )}

              {activeTab === 'invoices' && (
                <PageTransition key="tenant-invoices" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
                    <AnimatedTabs
                      layoutId="tenantInvoiceTabPill"
                      activeId={invoiceFilter}
                      onChange={setInvoiceFilter}
                      tabs={[
                        { id: '', label: `All (${invoices.length})` },
                        { id: 'Unpaid', label: `Due / Unpaid (${unpaidInvoicesCount})` },
                        { id: 'Paid', label: `Paid (${paidInvoicesCount})` },
                      ]}
                    />
                    <span className="text-xs text-slate-500">
                      Click <strong>Pay Online</strong> to settle due invoices instantly via bKash, Nagad, or Bank Transfer.
                    </span>
                  </div>

                  {filteredInvoices.length === 0 ? (
                    <EmptyState
                      icon={FileText}
                      title="No Billing Statements Found"
                      description="Your commercial unit billing statements and official payment receipts will appear here automatically."
                    />
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider">
                              <th className="py-3 px-4">Invoice &amp; Month</th>
                              <th className="py-3 px-4 text-right">Rent (৳)</th>
                              <th className="py-3 px-4 text-right">CAM (৳)</th>
                              <th className="py-3 px-4 text-right">Elec + VAT (৳)</th>
                              <th className="py-3 px-4 text-right">Total (৳)</th>
                              <th className="py-3 px-4 text-center">Status</th>
                              <th className="py-3 px-4">Settlement Details</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <AnimatePresence mode="wait">
                            <motion.tbody
                              key={invoiceFilter || 'all'}
                              initial={TABLE_FADE.initial}
                              animate={TABLE_FADE.animate}
                              exit={TABLE_FADE.exit}
                              transition={TABLE_FADE.transition}
                              className="divide-y divide-slate-100"
                            >
                              {filteredInvoices.map((inv) => {
                                const hasProof = Boolean(inv.payment_proof_path || inv.payment_proof_url);
                                const elecVat = Number(inv.electricity_bill || 0) + Number(inv.vat_amount || 0);

                                return (
                                  <tr
                                    key={inv.id}
                                    className="hover:bg-slate-50/90 transition-colors duration-150"
                                  >
                                    <td className="py-3 px-4">
                                      <div className="font-mono font-bold text-slate-900">{inv.invoice_no}</div>
                                      <div className="text-[11px] text-slate-500">{inv.billing_month}</div>
                                    </td>
                                    <td className="py-3 px-4 text-right text-slate-700">
                                      {formatBDT(inv.rent_amount)}
                                    </td>
                                    <td className="py-3 px-4 text-right text-slate-600">
                                      {formatBDT(inv.cam_charge)}
                                    </td>
                                    <td className="py-3 px-4 text-right text-slate-600">
                                      {formatBDT(elecVat)}
                                    </td>
                                    <td className="py-3 px-4 text-right font-black text-slate-950">
                                      {formatBDT(inv.total_payable_bdt)}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <span
                                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                          inv.status === 'Paid'
                                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                            : inv.status === 'Overdue'
                                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                                        }`}
                                      >
                                        {inv.status}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4">
                                      {inv.status === 'Paid' ? (
                                        <div>
                                          <div className="font-bold text-slate-800 text-[11px]">
                                            {formatPaymentMethod(inv.payment_method)}
                                          </div>
                                          <div className="font-mono text-[10px] text-slate-500">
                                            {inv.transaction_reference || 'Confirmed'}
                                          </div>
                                        </div>
                                      ) : (
                                        <span className="text-[11px] text-slate-400 italic">Payment Due</span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                        {inv.status !== 'Paid' && (
                                          <motion.button
                                            whileTap={{ scale: 0.97 }}
                                            type="button"
                                            onClick={() => setOnlinePayInvoice(inv)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-all shadow-sm"
                                          >
                                            <CreditCard className="w-3.5 h-3.5" />
                                            Pay Online
                                          </motion.button>
                                        )}

                                        {hasProof && (
                                          <motion.button
                                            whileTap={{ scale: 0.97 }}
                                            type="button"
                                            onClick={() => setProofInvoice(inv)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-bold text-[11px]"
                                          >
                                            <Eye className="w-3.5 h-3.5" />
                                            Proof
                                          </motion.button>
                                        )}

                                        <motion.button
                                          whileTap={{ scale: 0.97 }}
                                          type="button"
                                          onClick={() => setActivePrintInvoice(inv)}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-[11px] transition-all shadow-sm"
                                        >
                                          <Printer className="w-3.5 h-3.5" />
                                          Receipt
                                        </motion.button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </motion.tbody>
                          </AnimatePresence>
                        </table>
                      </div>
                    </div>
                  )}
                </PageTransition>
              )}

              {activeTab === 'tickets' && (
                <PageTransition key="tenant-tickets" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Facility Service Requests</h3>
                      <p className="text-xs text-slate-500">Report Central AC, electrical, or plumbing issues.</p>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleOpenTicketModal}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold uppercase tracking-wider transition-all"
                    >
                      <Plus className="w-4 h-4" /> New Ticket
                    </motion.button>
                  </div>

                  {tickets.length === 0 ? (
                    <EmptyState
                      icon={Wrench}
                      title="No Service Tickets Logged"
                      description="Need maintenance for your Central AC or electrical fittings? Submit a ticket anytime."
                      actionText="Submit Maintenance Request"
                      onAction={handleOpenTicketModal}
                    />
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider">
                              <th className="py-3 px-4">Ticket No</th>
                              <th className="py-3 px-4">Category</th>
                              <th className="py-3 px-4">Description</th>
                              <th className="py-3 px-4 text-center">Priority</th>
                              <th className="py-3 px-4 text-center">Status</th>
                              <th className="py-3 px-4">Logged On</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {tickets.map((t) => (
                              <tr
                                key={t.id}
                                className="hover:bg-slate-50/90 transition-colors duration-150"
                              >
                                <td className="py-3 px-4 font-mono font-bold text-slate-900">
                                  {t.ticket_no}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-800">
                                  {t.issue_category}
                                </td>
                                <td className="py-3 px-4 max-w-sm">
                                  <p className="text-slate-800 line-clamp-2">{t.description}</p>
                                  {t.resolution_notes && (
                                    <p className="text-[10px] text-emerald-700 italic mt-1">
                                      Engineers Note: {t.resolution_notes}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <span
                                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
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
                                <td className="py-3 px-4 text-center">
                                  <span
                                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                      t.status === 'Resolved' || t.status === 'Closed'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : t.status === 'In Progress'
                                        ? 'bg-sky-100 text-sky-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {t.status}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-[11px] text-slate-500">
                                  {formatDateTime(t.created_at)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </PageTransition>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* SUBMIT TICKET MODAL */}
      <MotionModal
        isOpen={showTicketModal}
        onClose={() => setShowTicketModal(false)}
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-400" />
            Submit Facility Request
          </h3>
          <button
            onClick={() => setShowTicketModal(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmitTicket} noValidate className="p-6 space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Issue Category *</label>
            <select
              required
              value={ticketForm.issue_category}
              onChange={(e) => setTicketForm({ ...ticketForm, issue_category: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
            >
              <option value="Central AC">Central AC / Climate Control</option>
              <option value="Electrical">Electrical Distribution / Lighting</option>
              <option value="Plumbing">Plumbing / Sanitation</option>
              <option value="Elevator">Elevator / Escalator Access</option>
              <option value="Security">Security &amp; Access Control</option>
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Urgency Level *</label>
            <select
              value={ticketForm.priority}
              onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
            >
              <option value="Low">Low - General Checkup</option>
              <option value="Medium">Medium - Regular Priority</option>
              <option value="High">High - Impairing Operations</option>
              <option value="Urgent">Urgent - Emergency Breakdown</option>
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Issue Description *</label>
            <textarea
              rows={4}
              required
              placeholder="Describe the problem, location in your unit, or abnormal sound/smell..."
              value={ticketForm.description}
              onChange={(e) => {
                setTicketForm({ ...ticketForm, description: e.target.value });
                if (ticketErrors.description) setTicketErrors({});
              }}
              className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                ticketErrors.description ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
              }`}
            />
            {ticketErrors.description && (
              <p className="text-[10px] font-semibold text-rose-600 mt-1">{ticketErrors.description}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setShowTicketModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={submittingTicket}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 font-bold uppercase tracking-wider"
            >
              {submittingTicket ? 'Submitting...' : 'Submit Request'}
            </motion.button>
          </div>
        </form>
      </MotionModal>

      {/* Modals rendered unconditionally for smooth exit transitions */}
      <TenantOnlinePayModal
        invoice={onlinePayInvoice}
        onClose={() => setOnlinePayInvoice(null)}
        onSuccess={(_, msg) => {
          setOnlinePayInvoice(null);
          notify('success', msg);
          fetchData();
        }}
        onError={(msg) => notify('error', msg)}
      />

      <PaymentProofModal
        invoice={proofInvoice}
        onClose={() => setProofInvoice(null)}
      />

      <InvoicePrintModal
        invoice={activePrintInvoice}
        onClose={() => setActivePrintInvoice(null)}
      />

      <LeaseAgreementModal
        lease={activeAgreementLease}
        onClose={() => setActiveAgreementLease(null)}
      />
    </div>
  );
}
