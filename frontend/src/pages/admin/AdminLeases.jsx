import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatBDT, formatDate } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import {
  validateETIN,
  validateBDPhone,
  validateNonNegative,
  validateDateRange,
  extractApiErrors,
} from '../../utils/validators';
import {
  FileCheck,
  Plus,
  Search,
  UserCheck,
  FileText,
  X,
  CheckCircle2,
  Eye,
  ShieldAlert,
  Mail,
  Lock,
  Copy,
  LogOut,
  KeyRound,
  Printer,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastBanner from '../../components/common/ToastBanner';
import LeaseAgreementModal from '../../components/agreements/LeaseAgreementModal';

export default function AdminLeases() {
  const { logout } = useAuth();
  const [leases, setLeases] = useState([]);
  const [vacantUnits, setVacantUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [selectedLeaseDetails, setSelectedLeaseDetails] = useState(null);
  const [agreementLease, setAgreementLease] = useState(null);
  const [terminateTarget, setTerminateTarget] = useState(null);
  const [terminating, setTerminating] = useState(false);

  // Executed Credentials Confirmation Modal
  const [executedCredentials, setExecutedCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  const [leaseForm, setLeaseForm] = useState({
    agreement_no: '',
    unit_id: '',
    company_or_shop_name: '',
    proprietor_name: '',
    phone_bd: '',
    trade_license_no: '',
    tin_no: '',
    security_deposit_bdt: '',
    advance_rent_bdt: '',
    start_date: '',
    end_date: '',
    status: 'Active',
    tenant_email: '',
    tenant_password: 'Tenant@1234',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [leasesRes, unitsRes] = await Promise.all([
        api.get('/leases'),
        api.get('/units?status=Vacant'),
      ]);
      setLeases(leasesRes.data?.leases?.data || leasesRes.data?.leases || []);
      setVacantUnits(unitsRes.data?.units?.data || unitsRes.data?.units || []);
    } catch (err) {
      console.error(err);
      notify('error', 'Could not load lease registry records.');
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

  const handleOpenNewLease = () => {
    const today = new Date().toISOString().split('T')[0];
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const nextYearStr = nextYear.toISOString().split('T')[0];

    const autoCode = 'TOC-LSE-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);

    setFormErrors({});
    setLeaseForm({
      agreement_no: autoCode,
      unit_id: vacantUnits[0]?.id || '',
      company_or_shop_name: '',
      proprietor_name: '',
      phone_bd: '+8801',
      trade_license_no: 'TRAD/DNCC/',
      tin_no: '',
      security_deposit_bdt: '',
      advance_rent_bdt: '',
      start_date: today,
      end_date: nextYearStr,
      status: 'Active',
      tenant_email: '',
      tenant_password: 'Tenant@1234',
    });
    setShowModal(true);
  };

  const validateLeaseForm = (form) => {
    const errors = {};
    if (!String(form.agreement_no || '').trim()) errors.agreement_no = 'Agreement No is required.';
    if (!form.unit_id) errors.unit_id = 'Please select a vacant unit.';
    if (!String(form.company_or_shop_name || '').trim()) {
      errors.company_or_shop_name = 'Company or shop trade name is required.';
    }
    if (!String(form.proprietor_name || '').trim()) {
      errors.proprietor_name = 'Proprietor / MD name is required.';
    }
    if (!String(form.trade_license_no || '').trim()) {
      errors.trade_license_no = 'Trade License number is required.';
    }

    const tinErr = validateETIN(form.tin_no, true);
    if (tinErr) errors.tin_no = tinErr;

    const phoneErr = validateBDPhone(form.phone_bd, true);
    if (phoneErr) errors.phone_bd = phoneErr;

    const depErr = validateNonNegative(form.security_deposit_bdt, 'Security deposit', true);
    if (depErr) errors.security_deposit_bdt = depErr;

    const advErr = validateNonNegative(form.advance_rent_bdt, 'Advance rent', true);
    if (advErr) errors.advance_rent_bdt = advErr;

    const dateErrs = validateDateRange(form.start_date, form.end_date);
    Object.assign(errors, dateErrs);

    if (form.tenant_password && form.tenant_password.length < 6) {
      errors.tenant_password = 'Tenant password must be at least 6 characters.';
    }

    return errors;
  };

  const updateLeaseField = (field, value) => {
    const updated = { ...leaseForm, [field]: value };
    setLeaseForm(updated);

    // Real-time inline feedback for edited critical fields
    setFormErrors((prev) => {
      const next = { ...prev };
      if (field === 'tin_no') {
        const err = validateETIN(value, true);
        if (err) next.tin_no = err;
        else delete next.tin_no;
      } else if (field === 'phone_bd') {
        const err = validateBDPhone(value, true);
        if (err) next.phone_bd = err;
        else delete next.phone_bd;
      } else if (field === 'security_deposit_bdt') {
        const err = validateNonNegative(value, 'Security deposit', true);
        if (err) next.security_deposit_bdt = err;
        else delete next.security_deposit_bdt;
      } else if (field === 'advance_rent_bdt') {
        const err = validateNonNegative(value, 'Advance rent', true);
        if (err) next.advance_rent_bdt = err;
        else delete next.advance_rent_bdt;
      } else if (field === 'start_date' || field === 'end_date') {
        const dErrs = validateDateRange(updated.start_date, updated.end_date);
        if (dErrs.start_date) next.start_date = dErrs.start_date;
        else delete next.start_date;
        if (dErrs.end_date) next.end_date = dErrs.end_date;
        else delete next.end_date;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleSaveLease = async (e) => {
    e.preventDefault();
    const errors = validateLeaseForm(leaseForm);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      notify('error', Object.values(errors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...leaseForm,
        tin_no: leaseForm.tin_no.trim(),
        phone_bd: leaseForm.phone_bd.trim(),
        tenant_email: leaseForm.tenant_email.trim(),
      };
      const res = await api.post('/leases', payload);
      notify('success', `Agreement ${leaseForm.agreement_no} executed! Unit marked as Occupied.`);
      setShowModal(false);

      const createdLease = res.data?.lease || null;
      const creds = res.data?.credentials || {
        email: payload.tenant_email || '',
        password: payload.tenant_password || 'Tenant@1234',
        role: 'tenant',
      };

      setExecutedCredentials({
        lease: createdLease,
        agreement_no: leaseForm.agreement_no,
        company_or_shop_name: leaseForm.company_or_shop_name,
        proprietor_name: leaseForm.proprietor_name,
        unit_id: leaseForm.unit_id,
        unit_no:
          vacantUnits.find((u) => u.id === parseInt(leaseForm.unit_id, 10))?.unit_no || 'Assigned Unit',
        email: creds.email,
        password: creds.password,
        role: 'tenant',
      });

      fetchData();
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Failed to create lease agreement.');
      setFormErrors((prev) => ({ ...prev, ...fieldErrors }));
      notify('error', message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredentials = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmTerminate = async () => {
    if (!terminateTarget) return;
    setTerminating(true);
    try {
      await api.post(`/leases/${terminateTarget.id}/terminate`);
      notify('success', `Agreement ${terminateTarget.agreement_no} terminated. Unit is now Vacant.`);
      if (selectedLeaseDetails?.id === terminateTarget.id) {
        setSelectedLeaseDetails(null);
      }
      setTerminateTarget(null);
      fetchData();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Error terminating lease.');
    } finally {
      setTerminating(false);
    }
  };

  const filteredLeases = leases.filter((l) => {
    const matchStatus = !filterStatus || l.status === filterStatus;
    const matchSearch =
      !search ||
      l.agreement_no?.toLowerCase().includes(search.toLowerCase()) ||
      l.company_or_shop_name?.toLowerCase().includes(search.toLowerCase()) ||
      l.proprietor_name?.toLowerCase().includes(search.toLowerCase()) ||
      l.tin_no?.includes(search) ||
      l.unit?.unit_no?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Header and Onboard Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Tenant Onboarding &amp; Lease Registry
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Execute commercial tenancy contracts with Bangladeshi Trade License, 12-digit e-TIN compliance, and printable Official Lease Deeds.
          </p>
        </div>

        <button
          onClick={handleOpenNewLease}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Onboard New Tenant
        </button>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search Agreement, Company, e-TIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="">All Lease Statuses</option>
            <option value="Active">Active</option>
            <option value="Terminated">Terminated</option>
            <option value="Expired">Expired</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          <strong>{filteredLeases.length}</strong> Agreements on record
        </div>
      </div>

      {/* Leases Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-xs text-slate-500 font-bold uppercase tracking-wider">
          Loading Lease Registry...
        </div>
      ) : filteredLeases.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No Commercial Leases Registered"
          description="Click 'Onboard New Tenant' to assign a vacant commercial shop or office suite to a tenant business."
          actionText="Onboard New Tenant"
          onAction={handleOpenNewLease}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Agreement No</th>
                  <th className="py-3 px-4">Demised Space</th>
                  <th className="py-3 px-4">Company &amp; Proprietor</th>
                  <th className="py-3 px-4">Trade License / e-TIN</th>
                  <th className="py-3 px-4 text-right">Security Deposit (৳)</th>
                  <th className="py-3 px-4">Tenure Period</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeases.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {l.agreement_no}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800">
                        Unit {l.unit?.unit_no || 'Unassigned'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {l.unit?.floor?.level_name} &bull; {l.unit?.size_sqft} sqft
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{l.company_or_shop_name}</div>
                      <div className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                        <UserCheck className="w-3 h-3 text-slate-400" />
                        {l.proprietor_name} ({l.phone_bd})
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-semibold">{l.trade_license_no}</div>
                      <div className="text-[10px] text-slate-500 font-mono">e-TIN: {l.tin_no}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900">
                      {formatBDT(l.security_deposit_bdt)}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-600">
                      {formatDate(l.start_date)} → {formatDate(l.end_date)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          l.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : l.status === 'Terminated'
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : 'bg-slate-100 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setAgreementLease(l)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 text-[10px] font-bold uppercase tracking-wider transition-all shadow-sm"
                          title="View & Print Official Lease Agreement"
                        >
                          <Printer className="w-3 h-3" />
                          View / Print Agreement
                        </button>
                        <button
                          onClick={() => setSelectedLeaseDetails(l)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                          title="Quick Summary"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {l.status === 'Active' && (
                          <button
                            onClick={() => setTerminateTarget(l)}
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            title="Terminate Agreement"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ONBOARD NEW TENANT */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-amber-400" />
                Execute Commercial Tenancy Agreement
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLease} noValidate className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Agreement No *</label>
                  <input
                    type="text"
                    required
                    value={leaseForm.agreement_no}
                    onChange={(e) => updateLeaseField('agreement_no', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.agreement_no ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.agreement_no && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.agreement_no}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assign Vacant Space *</label>
                  <select
                    required
                    value={leaseForm.unit_id}
                    onChange={(e) => updateLeaseField('unit_id', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.unit_id ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  >
                    <option value="">Select Vacant Unit</option>
                    {vacantUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {u.unit_no} ({u.floor?.level_name} &bull; {u.size_sqft} sqft &bull; ৳{u.base_rent_bdt}/mo)
                      </option>
                    ))}
                  </select>
                  {formErrors.unit_id && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.unit_id}</p>
                  )}
                  {vacantUnits.length === 0 && (
                    <p className="text-[10px] text-rose-500 mt-1">
                      No vacant units available. Create or free a unit first.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Company / Shop Trade Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Tech Solutions Ltd."
                    value={leaseForm.company_or_shop_name}
                    onChange={(e) => updateLeaseField('company_or_shop_name', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.company_or_shop_name ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.company_or_shop_name && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.company_or_shop_name}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Proprietor / MD Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mohammad Rafiqul Islam"
                    value={leaseForm.proprietor_name}
                    onChange={(e) => updateLeaseField('proprietor_name', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.proprietor_name ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.proprietor_name && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.proprietor_name}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone Number (BD) *</label>
                  <input
                    type="text"
                    required
                    placeholder="+88017XXXXXXXX"
                    value={leaseForm.phone_bd}
                    onChange={(e) => updateLeaseField('phone_bd', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.phone_bd ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.phone_bd && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.phone_bd}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Trade License No *</label>
                  <input
                    type="text"
                    required
                    placeholder="TRAD/DNCC/XXXXXX/2026"
                    value={leaseForm.trade_license_no}
                    onChange={(e) => updateLeaseField('trade_license_no', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.trade_license_no ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.trade_license_no && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.trade_license_no}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Exact 12-Digit e-TIN *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    required
                    placeholder="123456789012"
                    value={leaseForm.tin_no}
                    onChange={(e) => updateLeaseField('tin_no', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.tin_no ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.tin_no ? (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.tin_no}</p>
                  ) : (
                    <p className="text-[10px] text-slate-400 mt-1">
                      Must be exactly 12 numeric digits ({leaseForm.tin_no.trim().length}/12)
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Security Deposit (BDT ৳) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="e.g. 250000"
                    value={leaseForm.security_deposit_bdt}
                    onChange={(e) => updateLeaseField('security_deposit_bdt', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.security_deposit_bdt ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.security_deposit_bdt && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.security_deposit_bdt}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Advance Rent (BDT ৳) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="e.g. 100000"
                    value={leaseForm.advance_rent_bdt}
                    onChange={(e) => updateLeaseField('advance_rent_bdt', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.advance_rent_bdt ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.advance_rent_bdt && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.advance_rent_bdt}</p>
                  )}
                </div>
              </div>

              {/* Tenant Portal Account Credentials Setup */}
              <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-sky-900 font-bold">
                  <KeyRound className="w-4 h-4 text-sky-600" />
                  <span>Tenant Portal Account Credentials (For /login)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Tenant Login Email</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        placeholder="e.g. shop.tenant@totalofficecenter.com"
                        value={leaseForm.tenant_email}
                        onChange={(e) => updateLeaseField('tenant_email', e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-white border border-sky-300 rounded-xl text-slate-900 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none font-medium"
                      />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Leave blank to auto-generate based on company name.
                    </p>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Tenant Password *</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={leaseForm.tenant_password}
                        onChange={(e) => updateLeaseField('tenant_password', e.target.value)}
                        className={`w-full pl-9 pr-3 py-2 bg-white border rounded-xl text-slate-900 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none font-mono font-bold ${
                          formErrors.tenant_password ? 'border-rose-500' : 'border-sky-300'
                        }`}
                      />
                    </div>
                    {formErrors.tenant_password && (
                      <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.tenant_password}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Commencement Date *</label>
                  <input
                    type="date"
                    required
                    value={leaseForm.start_date}
                    onChange={(e) => updateLeaseField('start_date', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.start_date ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.start_date && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.start_date}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Expiration Date *</label>
                  <input
                    type="date"
                    required
                    value={leaseForm.end_date}
                    onChange={(e) => updateLeaseField('end_date', e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      formErrors.end_date ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.end_date && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.end_date}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={vacantUnits.length === 0 || submitting}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 font-bold uppercase tracking-wider"
                >
                  {submitting ? 'Executing...' : 'Execute Agreement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EXECUTED LEASE & TENANT CREDENTIALS CONFIRMATION */}
      {executedCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-emerald-200 overflow-hidden">
            <div className="p-6 bg-gradient-to-br from-slate-900 to-slate-950 text-white border-b border-emerald-500/30">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold uppercase tracking-wide">
                    Lease Executed &amp; Tenant Account Created!
                  </h3>
                  <p className="text-xs text-emerald-300">
                    Agreement #{executedCredentials.agreement_no} &bull; Unit {executedCredentials.unit_no}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Commercial Business &amp; Unit
                </span>
                <p className="text-sm font-bold text-slate-900">
                  {executedCredentials.company_or_shop_name} ({executedCredentials.proprietor_name})
                </p>
                <p className="text-slate-600 font-medium">
                  Allocated Unit: <strong>{executedCredentials.unit_no}</strong> (Marked as Occupied)
                </p>
              </div>

              <div className="p-4 bg-sky-50/80 border border-sky-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-sky-200">
                  <span className="font-extrabold text-sky-950 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-sky-600" />
                    Tenant Portal Login Credentials
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
                    Role: tenant
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500">Sign-in Email:</span>
                  <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {executedCredentials.email}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500">Password:</span>
                  <span className="font-mono font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    {executedCredentials.password}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {executedCredentials.lease && (
                  <button
                    type="button"
                    onClick={() => {
                      const l = executedCredentials.lease;
                      setExecutedCredentials(null);
                      setAgreementLease(l);
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    View / Print Official Lease Agreement
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    handleCopyCredentials(
                      `Total Office Center - Tenant Login Credentials:\nAgreement: ${executedCredentials.agreement_no}\nUnit: ${executedCredentials.unit_no}\nEmail: ${executedCredentials.email}\nPassword: ${executedCredentials.password}\nPortal URL: /login`
                    )
                  }
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  {copied ? 'Copied!' : 'Copy Credentials'}
                </button>

                <button
                  type="button"
                  onClick={() => logout()}
                  className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out to Test Tenant
                </button>
              </div>

              <button
                type="button"
                onClick={() => setExecutedCredentials(null)}
                className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase tracking-wider transition-all"
              >
                Done / Back to Lease Registry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW LEASE QUICK SUMMARY */}
      {selectedLeaseDetails && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-amber-400" />
                Agreement #{selectedLeaseDetails.agreement_no}
              </h3>
              <button
                onClick={() => setSelectedLeaseDetails(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Company / Business
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {selectedLeaseDetails.company_or_shop_name}
                  </p>
                  <p className="text-slate-600">Proprietor: {selectedLeaseDetails.proprietor_name}</p>
                  <p className="text-slate-600">Phone: {selectedLeaseDetails.phone_bd}</p>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Demised Space
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    Unit {selectedLeaseDetails.unit?.unit_no}
                  </p>
                  <p className="text-slate-600">
                    {selectedLeaseDetails.unit?.floor?.level_name} ({selectedLeaseDetails.unit?.floor?.zone_type})
                  </p>
                  <p className="text-slate-600">{selectedLeaseDetails.unit?.size_sqft} Sq. Ft.</p>
                </div>
              </div>

              {selectedLeaseDetails.tenant && (
                <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-sky-800 uppercase tracking-wider block">
                      Linked Tenant Login Account
                    </span>
                    <span className="font-mono font-bold text-sky-950 text-xs">
                      {selectedLeaseDetails.tenant.email}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
                    Tenant Portal Enabled
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <span className="text-slate-500 block">Trade License:</span>
                  <p className="font-mono font-bold text-slate-900">{selectedLeaseDetails.trade_license_no}</p>
                </div>
                <div>
                  <span className="text-slate-500 block">12-Digit e-TIN:</span>
                  <p className="font-mono font-bold text-slate-900">{selectedLeaseDetails.tin_no}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-amber-50/60 border border-amber-200 rounded-xl">
                <div>
                  <span className="text-amber-800 font-semibold block">Security Deposit Held:</span>
                  <p className="text-sm font-black text-amber-950">
                    {formatBDT(selectedLeaseDetails.security_deposit_bdt)}
                  </p>
                </div>
                <div>
                  <span className="text-amber-800 font-semibold block">Advance Rent Balance:</span>
                  <p className="text-sm font-black text-amber-950">
                    {formatBDT(selectedLeaseDetails.advance_rent_bdt)}
                  </p>
                </div>
              </div>

              <div className="text-slate-600">
                <span>Contract Tenure: </span>
                <strong className="text-slate-900">
                  {formatDate(selectedLeaseDetails.start_date)} to {formatDate(selectedLeaseDetails.end_date)}
                </strong>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedLeaseDetails;
                      setSelectedLeaseDetails(null);
                      setAgreementLease(target);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <Printer className="w-4 h-4" />
                    View / Print Agreement
                  </button>

                  {selectedLeaseDetails.status === 'Active' && (
                    <button
                      type="button"
                      onClick={() => setTerminateTarget(selectedLeaseDetails)}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 flex items-center gap-1.5"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      Terminate Lease
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedLeaseDetails(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL LEASE AGREEMENT PRINT MODAL */}
      {agreementLease && (
        <LeaseAgreementModal
          lease={agreementLease}
          onClose={() => setAgreementLease(null)}
        />
      )}

      {/* TERMINATE LEASE CONFIRMATION DIALOG */}
      <ConfirmDialog
        open={Boolean(terminateTarget)}
        title="Terminate Commercial Lease"
        message={
          terminateTarget
            ? `Are you sure you want to terminate Agreement ${terminateTarget.agreement_no} for ${terminateTarget.company_or_shop_name}? This will mark Unit ${terminateTarget.unit?.unit_no || ''} back to Vacant status.`
            : ''
        }
        confirmText="Terminate Lease"
        variant="danger"
        loading={terminating}
        onConfirm={handleConfirmTerminate}
        onCancel={() => setTerminateTarget(null)}
      />
    </div>
  );
}
