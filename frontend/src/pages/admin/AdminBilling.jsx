import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import {
  formatBDT,
  formatPaymentMethod,
  formatPaidByRole,
} from '../../utils/formatters';
import {
  validateMeterReadings,
  validateNonNegative,
  extractApiErrors,
} from '../../utils/validators';
import {
  FileText,
  Plus,
  Search,
  Printer,
  CreditCard,
  X,
  Zap,
  Calculator,
  Eye,
  RefreshCw,
  Calendar,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ToastBanner from '../../components/common/ToastBanner';
import InvoicePrintModal from '../../components/common/InvoicePrintModal';
import AdminRecordPaymentModal from '../../components/billing/AdminRecordPaymentModal';
import PaymentProofModal from '../../components/billing/PaymentProofModal';
import {
  StaggerGrid,
  HoverCard,
  AnimatedNumber,
  MotionModal,
  AnimatedTabs,
} from '../../components/common/MotionPrimitives';
import { EASE_SMOOTH, TABLE_FADE } from '../../utils/motionConfig';

export default function AdminBilling({ onSelectInvoice }) {
  const { user } = useAuth();
  const isAccountsOfficer = user?.role === 'accounts_officer';
  const [invoices, setInvoices] = useState([]);
  const [units, setUnits] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMethod, setFilterMethod] = useState('');

  // Generate Invoice Modal
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateErrors, setGenerateErrors] = useState({});
  const [generateForm, setGenerateForm] = useState({
    unit_id: '',
    billing_month: 'January 2026',
    prev_meter_unit: '0',
    curr_meter_unit: '0',
    unit_rate: '12.50',
    vat_percentage: '5.00',
  });

  // Payment, Proof & Print Modals
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [proofInvoice, setProofInvoice] = useState(null);
  const [printModalInvoice, setPrintModalInvoice] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, unitsRes] = await Promise.all([
        api.get('/invoices'),
        api.get('/units'),
      ]);
      setInvoices(invRes.data?.invoices?.data || invRes.data?.invoices || []);
      setSummary(invRes.data?.summary || {});
      setUnits(unitsRes.data?.units?.data || unitsRes.data?.units || []);
    } catch (err) {
      console.error(err);
      notify('error', 'Error loading billing records.');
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

  const handleOpenGenerate = () => {
    const curMonth = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
    setGenerateErrors({});
    setGenerateForm({
      unit_id: units[0]?.id || '',
      billing_month: curMonth,
      prev_meter_unit: '120.00',
      curr_meter_unit: '340.00',
      unit_rate: '12.50',
      vat_percentage: '5.00',
    });
    setShowGenerateModal(true);
  };

  const selectedUnit = units.find((u) => String(u.id) === String(generateForm.unit_id));
  const baseRent = Number(selectedUnit?.base_rent_bdt || 0);
  const camAmt = Number(selectedUnit?.size_sqft || 0) * Number(selectedUnit?.cam_rate_per_sqft || 15);
  const electricityUnits = Math.max(
    0,
    Number(generateForm.curr_meter_unit || 0) - Number(generateForm.prev_meter_unit || 0)
  );
  const electricityBill = electricityUnits * Number(generateForm.unit_rate || 12.5);
  const subTotal = baseRent + camAmt + electricityBill;
  const vatAmount = subTotal * (Number(generateForm.vat_percentage || 5) / 100);
  const grandTotal = subTotal + vatAmount;

  const updateGenerateField = (field, value) => {
    const updated = { ...generateForm, [field]: value };
    setGenerateForm(updated);

    setGenerateErrors((prev) => {
      const next = { ...prev };
      if (field === 'prev_meter_unit' || field === 'curr_meter_unit') {
        delete next.prev_meter_unit;
        delete next.curr_meter_unit;
        Object.assign(next, validateMeterReadings(updated.prev_meter_unit, updated.curr_meter_unit));
      } else if (field === 'unit_rate') {
        const err = validateNonNegative(value, 'Unit rate', true);
        if (err) next.unit_rate = err;
        else delete next.unit_rate;
      } else if (field === 'vat_percentage') {
        const err = validateNonNegative(value, 'VAT percentage', true);
        if (err) next.vat_percentage = err;
        else if (Number(value) > 100) next.vat_percentage = 'VAT percentage cannot exceed 100%.';
        else delete next.vat_percentage;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!generateForm.unit_id) errors.unit_id = 'Please select a unit.';
    if (!String(generateForm.billing_month || '').trim()) {
      errors.billing_month = 'Billing month is required.';
    }
    Object.assign(
      errors,
      validateMeterReadings(generateForm.prev_meter_unit, generateForm.curr_meter_unit)
    );
    const rateErr = validateNonNegative(generateForm.unit_rate, 'Unit rate', true);
    if (rateErr) errors.unit_rate = rateErr;
    const vatErr = validateNonNegative(generateForm.vat_percentage, 'VAT percentage', true);
    if (vatErr) errors.vat_percentage = vatErr;
    else if (Number(generateForm.vat_percentage) > 100) {
      errors.vat_percentage = 'VAT percentage cannot exceed 100%.';
    }

    if (Object.keys(errors).length > 0) {
      setGenerateErrors(errors);
      notify('error', Object.values(errors)[0]);
      return;
    }

    setGenerating(true);
    try {
      const res = await api.post('/invoices', {
        ...generateForm,
        rent_amount: baseRent,
        cam_charge: camAmt,
      });
      notify('success', `Invoice ${res.data?.invoice?.invoice_no} generated successfully.`);
      setShowGenerateModal(false);
      fetchData();
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Error generating bill.');
      setGenerateErrors((prev) => ({ ...prev, ...fieldErrors }));
      notify('error', message);
    } finally {
      setGenerating(false);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const matchStatus = !filterStatus || inv.status === filterStatus;
    const matchMethod = !filterMethod || inv.payment_method === filterMethod;
    const q = search.toLowerCase();
    const matchSearch =
      !search ||
      inv.invoice_no?.toLowerCase().includes(q) ||
      inv.unit?.unit_no?.toLowerCase().includes(q) ||
      inv.lease?.company_or_shop_name?.toLowerCase().includes(q) ||
      inv.transaction_reference?.toLowerCase().includes(q);
    return matchStatus && matchMethod && matchSearch;
  });

  const getMethodBadgeClass = (method) => {
    const m = String(method || '').toLowerCase();
    if (m === 'online_banking') return 'bg-sky-50 text-sky-800 border-sky-200';
    if (m === 'cheque') return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    if (m === 'cash') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const paidCount = invoices.filter((i) => i.status === 'Paid').length;
  const unpaidCount = invoices.filter((i) => i.status === 'Unpaid').length;
  const overdueCount = invoices.filter((i) => i.status === 'Overdue').length;
  const totalBilledNum = Number(summary.total_billed_bdt || 0);
  const totalCollectedNum = Number(summary.total_collected_bdt || 0);
  const collectionPct = totalBilledNum > 0 ? Math.min(100, Math.round((totalCollectedNum / totalBilledNum) * 100)) : 0;
  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Executive Accounts Welcome Banner (Shown prominently on Accounts Officer Workspace) */}
      {isAccountsOfficer && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE_SMOOTH }}
          className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl relative overflow-hidden"
        >
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-extrabold uppercase tracking-widest">
                  <ShieldCheck className="w-3 h-3" />
                  Accounts Officer Desk
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  {todayFormatted}
                </span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white">
                Welcome, {user?.name || 'Accounts Officer'}
              </h2>
              <p className="text-xs text-slate-400">
                {unpaidCount + overdueCount} Pending / Overdue statements awaiting verification &bull; {collectionPct}% collection efficiency achieved.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleOpenGenerate}
                disabled={units.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-amber-500/15"
              >
                <Plus className="w-4 h-4" />
                Generate Monthly Bills
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setFilterStatus('Unpaid')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-400 text-xs font-bold"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Verify Payments ({unpaidCount})
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Header and Generate Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Billing &amp; Payment Reconciliation
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate BDT ৳ utility invoices, settle Cash/Cheque/Online payments with audit proof, and auto-sync Tenant self-payments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-600 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleOpenGenerate}
            disabled={units.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Generate Monthly Bill
          </motion.button>
        </div>
      </div>

      {/* 4 Financial Reconciliation KPI Cards */}
      <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <HoverCard className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Total Billed
          </span>
          <div className="text-xl font-black text-slate-900">
            <AnimatedNumber value={summary.total_billed_bdt || 0} formatter={(v) => formatBDT(v)} />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">{invoices.length} Total Statements</p>
        </HoverCard>

        <HoverCard className="p-4 rounded-2xl bg-white border border-emerald-200/80 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block mb-1">
            Total Collected ({collectionPct}%)
          </span>
          <div className="text-xl font-black text-emerald-600">
            <AnimatedNumber value={summary.total_collected_bdt || 0} formatter={(v) => formatBDT(v)} />
          </div>
          <div className="mt-2 w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${collectionPct}%` }}
              transition={{ duration: 0.85, ease: EASE_SMOOTH }}
              className="h-full bg-emerald-500 rounded-full"
            />
          </div>
        </HoverCard>

        <HoverCard className="p-4 rounded-2xl bg-white border border-amber-200/80 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 block mb-1">
            Pending Collection
          </span>
          <div className="text-xl font-black text-amber-600">
            <AnimatedNumber
              value={
                summary.total_pending_bdt ??
                (Number(summary.total_unpaid_bdt) || 0) + (Number(summary.total_overdue_bdt) || 0)
              }
              formatter={(v) => formatBDT(v)}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Unpaid: {formatBDT(summary.total_unpaid_bdt)} &bull; Overdue: {formatBDT(summary.total_overdue_bdt)}
          </p>
        </HoverCard>

        <HoverCard className="p-4 rounded-2xl bg-white border border-sky-200/80 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 block mb-1">
            Online vs Cheque / Cash
          </span>
          <div className="text-sm font-black text-sky-700 mt-0.5">
            Online: <AnimatedNumber value={summary.paid_online_bdt || 0} formatter={(v) => formatBDT(v)} />
          </div>
          <div className="text-xs font-bold text-indigo-700 mt-0.5">
            Cheque/Cash:{' '}
            <AnimatedNumber value={summary.paid_cheque_cash_bdt || 0} formatter={(v) => formatBDT(v)} />
          </div>
          <p className="text-[10px] text-slate-500 mt-1">
            {summary.paid_online_count || 0} Online &bull; {summary.paid_cheque_cash_count || 0} Cheque/Cash
          </p>
        </HoverCard>
      </StaggerGrid>

      {/* Filter Tabs + Search Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm">
        <AnimatedTabs
          layoutId="billingStatusTabPill"
          activeId={filterStatus}
          onChange={setFilterStatus}
          tabs={[
            { id: '', label: `All (${invoices.length})` },
            { id: 'Paid', label: `Paid (${paidCount})` },
            { id: 'Unpaid', label: `Unpaid (${unpaidCount})` },
            ...(overdueCount > 0 ? [{ id: 'Overdue', label: `Overdue (${overdueCount})` }] : []),
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterMethod}
            onChange={(e) => setFilterMethod(e.target.value)}
            className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="">All Payment Methods</option>
            <option value="online_banking">Online Banking / MFS</option>
            <option value="cheque">Cheque</option>
            <option value="cash">Cash</option>
          </select>

          <div className="relative min-w-[230px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
            <input
              type="text"
              placeholder="Search Invoice #, Unit, Txn Ref..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Invoices Reconciliation Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-xs text-slate-500 font-bold uppercase tracking-wider">
          Loading Commercial Billing Statements...
        </div>
      ) : filteredInvoices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Commercial Bills Match This View"
          description={
            units.length === 0
              ? 'Create a unit in Space & Floors before generating monthly bills.'
              : "Use the 'Generate Monthly Bill' button or adjust filters to inspect commercial invoices."
          }
          actionText={units.length > 0 && invoices.length === 0 ? 'Generate First Bill' : undefined}
          onAction={units.length > 0 && invoices.length === 0 ? handleOpenGenerate : undefined}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Invoice &amp; Period</th>
                  <th className="py-3 px-4">Demised Unit &amp; Tenant</th>
                  <th className="py-3 px-4 text-right">Rent + CAM + Util.</th>
                  <th className="py-3 px-4 text-right">Total Payable (৳)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Payment Method &amp; Ref</th>
                  <th className="py-3 px-4 text-right">Actions &amp; Proof</th>
                </tr>
              </thead>
              <AnimatePresence mode="wait">
                <motion.tbody
                  key={`${filterStatus}-${filterMethod}-${search}`}
                  initial={TABLE_FADE.initial}
                  animate={TABLE_FADE.animate}
                  exit={TABLE_FADE.exit}
                  transition={TABLE_FADE.transition}
                  className="divide-y divide-slate-100"
                >
                  {filteredInvoices.map((inv) => {
                    const hasProof = Boolean(inv.payment_proof_path || inv.payment_proof_url);
                    const roleLabel = formatPaidByRole(inv.paid_by_role);

                    return (
                      <tr
                        key={inv.id}
                        className="hover:bg-slate-50/90 transition-colors duration-150"
                      >
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-slate-900">{inv.invoice_no}</div>
                          <div className="text-[11px] text-slate-500">{inv.billing_month}</div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800">
                            Unit {inv.unit?.unit_no || 'N/A'}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {inv.lease?.company_or_shop_name || 'Individual Lease'}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right text-[11px] text-slate-600">
                          <div>Rent: {formatBDT(inv.rent_amount)}</div>
                          <div>
                            CAM: {formatBDT(inv.cam_charge)} &bull; Elec: {formatBDT(inv.electricity_bill)}
                          </div>
                          <div className="text-slate-500">VAT: {formatBDT(inv.vat_amount)}</div>
                        </td>

                        <td className="py-3 px-4 text-right font-black text-slate-950 text-sm">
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
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-1">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${getMethodBadgeClass(
                                    inv.payment_method
                                  )}`}
                                >
                                  {formatPaymentMethod(inv.payment_method)}
                                </span>
                                {roleLabel && (
                                  <span
                                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                      inv.paid_by_role === 'tenant'
                                        ? 'bg-amber-100 text-amber-900'
                                        : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {roleLabel}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-slate-600">
                                {inv.transaction_reference || 'No Ref'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Awaiting payment</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {hasProof && (
                              <motion.button
                                whileTap={{ scale: 0.97 }}
                                type="button"
                                onClick={() => setProofInvoice(inv)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-bold text-[10px] uppercase tracking-wider transition-all"
                                title="Inspect Uploaded Payment Proof"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                View Proof
                              </motion.button>
                            )}

                            {inv.status !== 'Paid' && (
                              <motion.button
                                whileTap={{ scale: 0.97 }}
                                type="button"
                                onClick={() => setPaymentInvoice(inv)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase tracking-wider transition-all shadow-sm"
                                title="Record Cash, Cheque or Online Payment"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                Record Pay
                              </motion.button>
                            )}

                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => (onSelectInvoice ? onSelectInvoice(inv) : setPrintModalInvoice(inv))}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                              title="Print Official Tax Receipt"
                            >
                              <Printer className="w-4 h-4" />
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

      {/* MODAL: GENERATE COMMERCIAL INVOICE */}
      <MotionModal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        maxWidthClass="max-w-xl"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-amber-400" />
            Generate Commercial Monthly Statement
          </h3>
          <button
            onClick={() => setShowGenerateModal(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleGenerateInvoice} noValidate className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Select Unit *</label>
              <select
                required
                value={generateForm.unit_id}
                onChange={(e) => updateGenerateField('unit_id', e.target.value)}
                className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                  generateErrors.unit_id ? 'border-rose-500' : 'border-slate-200'
                }`}
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.unit_no} ({u.unit_type} &bull; {u.size_sqft} sqft)
                  </option>
                ))}
              </select>
              {generateErrors.unit_id && (
                <p className="text-[10px] font-semibold text-rose-600 mt-1">{generateErrors.unit_id}</p>
              )}
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Billing Month *</label>
              <input
                type="text"
                required
                placeholder="e.g. January 2026"
                value={generateForm.billing_month}
                onChange={(e) => updateGenerateField('billing_month', e.target.value)}
                className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                  generateErrors.billing_month ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                }`}
              />
              {generateErrors.billing_month && (
                <p className="text-[10px] font-semibold text-rose-600 mt-1">{generateErrors.billing_month}</p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Sub-Meter Electricity Meter Reading (kWh)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Previous (kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={generateForm.prev_meter_unit}
                  onChange={(e) => updateGenerateField('prev_meter_unit', e.target.value)}
                  className={`w-full px-3 py-1.5 bg-white border rounded-lg text-slate-900 font-mono font-bold ${
                    generateErrors.prev_meter_unit ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                  }`}
                />
                {generateErrors.prev_meter_unit && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{generateErrors.prev_meter_unit}</p>
                )}
              </div>

              <div>
                <label className="text-slate-600 font-semibold block mb-1">Current (kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={generateForm.curr_meter_unit}
                  onChange={(e) => updateGenerateField('curr_meter_unit', e.target.value)}
                  className={`w-full px-3 py-1.5 bg-white border rounded-lg text-slate-900 font-mono font-bold ${
                    generateErrors.curr_meter_unit ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                  }`}
                />
                {generateErrors.curr_meter_unit && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{generateErrors.curr_meter_unit}</p>
                )}
              </div>

              <div>
                <label className="text-slate-600 font-semibold block mb-1">Unit Rate (৳)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={generateForm.unit_rate}
                  onChange={(e) => updateGenerateField('unit_rate', e.target.value)}
                  className={`w-full px-3 py-1.5 bg-white border rounded-lg text-slate-900 font-mono font-bold ${
                    generateErrors.unit_rate ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                  }`}
                />
                {generateErrors.unit_rate && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{generateErrors.unit_rate}</p>
                )}
              </div>
            </div>

            <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t border-slate-200">
              <span>Consumption: <strong>{electricityUnits.toFixed(2)} Units</strong></span>
              <span>Calculated Bill: <strong className="text-slate-900">{formatBDT(electricityBill)}</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Commercial VAT (%)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={generateForm.vat_percentage}
                onChange={(e) => updateGenerateField('vat_percentage', e.target.value)}
                className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono ${
                  generateErrors.vat_percentage ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                }`}
              />
              {generateErrors.vat_percentage && (
                <p className="text-[10px] font-semibold text-rose-600 mt-1">{generateErrors.vat_percentage}</p>
              )}
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">VAT Amount (৳)</label>
              <div className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold">
                {formatBDT(vatAmount)}
              </div>
            </div>
          </div>

          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1.5 text-xs text-amber-950">
            <div className="flex justify-between">
              <span>Base Monthly Rent:</span>
              <strong>{formatBDT(baseRent)}</strong>
            </div>
            <div className="flex justify-between">
              <span>CAM Charge (Sq. Ft. &times; ৳{selectedUnit?.cam_rate_per_sqft || 15}):</span>
              <strong>{formatBDT(camAmt)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Electricity Bill:</span>
              <strong>{formatBDT(electricityBill)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Commercial VAT ({generateForm.vat_percentage}%):</span>
              <strong>{formatBDT(vatAmount)}</strong>
            </div>
            <div className="flex justify-between pt-2 border-t border-amber-300 text-sm font-black text-slate-950">
              <span>Grand Total Payable:</span>
              <span>{formatBDT(grandTotal)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setShowGenerateModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={generating}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 font-bold uppercase tracking-wider"
            >
              {generating ? 'Issuing...' : 'Generate & Issue Bill'}
            </motion.button>
          </div>
        </form>
      </MotionModal>

      {/* Modals rendered unconditionally so AnimatePresence exit animations play cleanly */}
      <AdminRecordPaymentModal
        invoice={paymentInvoice}
        onClose={() => setPaymentInvoice(null)}
        onSuccess={(_, msg) => {
          setPaymentInvoice(null);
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
        invoice={printModalInvoice}
        onClose={() => setPrintModalInvoice(null)}
      />
    </div>
  );
}
