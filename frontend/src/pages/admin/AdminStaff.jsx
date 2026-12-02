import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatDate } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { validateBDPhone, extractApiErrors } from '../../utils/validators';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  CheckCircle2,
  Copy,
  Lock,
  Mail,
  Phone,
  User,
  KeyRound,
  X,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ToastBanner from '../../components/common/ToastBanner';

export default function AdminStaff() {
  const { user: currentAuthUser, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Add Staff Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '+8801',
    role: 'accounts_officer',
    password: 'Staff@1234',
    is_active: true,
  });

  // Success Created Modal
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      let url = '/users?';
      if (roleFilter) url += `role=${roleFilter}&`;
      if (search) url += `search=${encodeURIComponent(search)}&`;

      const res = await api.get(url);
      const userList = res.data?.users?.data || res.data?.users || [];
      setUsers(userList);
    } catch (err) {
      console.error(err);
      notify('error', 'Could not load user accounts list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const notify = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleOpenAddModal = (defaultRole = 'accounts_officer') => {
    setFormErrors({});
    setStaffForm({
      name: '',
      email: '',
      phone: '+8801',
      role: defaultRole,
      password: 'Staff@1234',
      is_active: true,
    });
    setShowAddModal(true);
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!String(staffForm.name || '').trim()) errs.name = 'Full name is required.';
    if (!String(staffForm.email || '').trim()) errs.email = 'Corporate email is required.';
    const phoneErr = validateBDPhone(staffForm.phone, false);
    if (phoneErr) errs.phone = phoneErr;
    if (!staffForm.password || staffForm.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      notify('error', Object.values(errs)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...staffForm,
        name: staffForm.name.trim(),
        email: staffForm.email.trim().toLowerCase(),
        phone: staffForm.phone === '+8801' ? '' : staffForm.phone.trim(),
      };
      await api.post('/users', payload);
      notify('success', `Staff user ${payload.name} registered successfully!`);
      setShowAddModal(false);
      setCreatedCredentials({
        name: payload.name,
        email: payload.email,
        password: payload.password,
        role: payload.role,
      });
      fetchUsers();
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Failed to create staff account.');
      setFormErrors((prev) => ({ ...prev, ...fieldErrors }));
      notify('error', message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (user) => {
    if (user.email === 'admin@totalofficecenter.com') {
      notify('error', 'Primary Super Admin account cannot be deactivated.');
      return;
    }
    try {
      const res = await api.patch(`/users/${user.id}/toggle-status`);
      notify('success', res.data?.message || 'User status updated.');
      fetchUsers();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Failed to update user status.');
    }
  };

  const handleCopyCredentials = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalUsers = users.length;
  const accountsOfficersCount = users.filter((u) => u.role === 'accounts_officer').length;
  const parkingOperatorsCount = users.filter((u) => u.role === 'parking_operator').length;
  const tenantsCount = users.filter((u) => u.role === 'tenant').length;

  const getRoleBadge = (role) => {
    switch (role) {
      case 'super_admin':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            Super Admin
          </span>
        );
      case 'accounts_officer':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            Accounts Officer
          </span>
        );
      case 'parking_operator':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
            Parking Operator
          </span>
        );
      case 'tenant':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
            Tenant Account
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
            {role}
          </span>
        );
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      u.name?.toLowerCase().includes(s) ||
      u.email?.toLowerCase().includes(s) ||
      u.phone?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Staff &amp; User Management
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-400 border border-amber-500/40">
              Enterprise RBAC
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create and manage corporate staff accounts for Accounts Officers and Basement Parking Operators.
          </p>
        </div>

        <button
          onClick={() => handleOpenAddModal('accounts_officer')}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold transition-all shadow-md shadow-slate-900/10 active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          Add Staff User
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <Users className="w-5 h-5 text-slate-800" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Users</p>
            <p className="text-xl font-black text-slate-900">{totalUsers}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Accounts Officers</p>
            <p className="text-xl font-black text-slate-900">{accountsOfficersCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-indigo-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
            <KeyRound className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">Parking Operators</p>
            <p className="text-xl font-black text-slate-900">{parkingOperatorsCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-sky-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold">
            <User className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-sky-600 uppercase tracking-wider">Registered Tenants</p>
            <p className="text-xl font-black text-slate-900">{tenantsCount}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
          <button
            onClick={() => setRoleFilter('')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              roleFilter === ''
                ? 'bg-slate-900 text-amber-400'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Accounts ({totalUsers})
          </button>
          <button
            onClick={() => setRoleFilter('accounts_officer')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              roleFilter === 'accounts_officer'
                ? 'bg-emerald-700 text-white'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            Accounts Officers ({accountsOfficersCount})
          </button>
          <button
            onClick={() => setRoleFilter('parking_operator')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              roleFilter === 'parking_operator'
                ? 'bg-indigo-700 text-white'
                : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
            }`}
          >
            Parking Operators ({parkingOperatorsCount})
          </button>
          <button
            onClick={() => setRoleFilter('tenant')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              roleFilter === 'tenant'
                ? 'bg-sky-700 text-white'
                : 'bg-sky-50 text-sky-800 hover:bg-sky-100'
            }`}
          >
            Tenants ({tenantsCount})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-16 text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin text-amber-500 mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider">Loading System Staff Accounts...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            title="No Staff Accounts Found"
            description={
              search || roleFilter
                ? 'No users match your active filter criteria.'
                : 'No additional staff accounts created yet. Click "Add Staff User" to register accounts officers or parking operators.'
            }
            actionText="Register Staff User"
            onAction={() => handleOpenAddModal('accounts_officer')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">User / Staff Member</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Assigned Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredUsers.map((u) => {
                  const isPrimaryAdmin = u.email === 'admin@totalofficecenter.com';
                  const isCurrentSession = u.email === currentAuthUser?.email;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-medium">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                            {u.name?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block flex items-center gap-1.5">
                              {u.name}
                              {isPrimaryAdmin && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 font-extrabold uppercase">
                                  Primary
                                </span>
                              )}
                              {isCurrentSession && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-200 text-slate-800 font-bold uppercase">
                                  You
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">{u.email}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                        {u.phone || '—'}
                      </td>

                      <td className="py-3.5 px-4">{getRoleBadge(u.role)}</td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          ></span>
                          {u.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        {formatDate(u.created_at)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isPrimaryAdmin && (
                            <button
                              onClick={() => handleToggleStatus(u)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                                u.is_active
                                  ? 'border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-rose-600'
                                  : 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                              }`}
                            >
                              {u.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold uppercase tracking-wide">Add New Staff Account</h3>
                  <p className="text-xs text-slate-400">Register employee credentials for TOC complex</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} noValidate className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tanvir Ahmed"
                    value={staffForm.name}
                    onChange={(e) => {
                      setStaffForm({ ...staffForm, name: e.target.value });
                      setFormErrors((p) => ({ ...p, name: undefined }));
                    }}
                    className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium ${
                      formErrors.name ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                </div>
                {formErrors.name && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Corporate Work Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. tanvir.accounts@totalofficecenter.com"
                    value={staffForm.email}
                    onChange={(e) => {
                      setStaffForm({ ...staffForm, email: e.target.value });
                      setFormErrors((p) => ({ ...p, email: undefined }));
                    }}
                    className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium ${
                      formErrors.email ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                </div>
                {formErrors.email && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Bangladeshi Mobile Phone
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="+88017XXXXXXXX"
                    value={staffForm.phone}
                    onChange={(e) => {
                      setStaffForm({ ...staffForm, phone: e.target.value });
                      const err = validateBDPhone(e.target.value, false);
                      setFormErrors((p) => ({ ...p, phone: err || undefined }));
                    }}
                    className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono font-medium ${
                      formErrors.phone ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                </div>
                {formErrors.phone && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Assigned Operational Role *
                </label>
                <select
                  required
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold"
                >
                  <option value="accounts_officer">Accounts Officer (Billing, CAM &amp; Financial Invoices)</option>
                  <option value="parking_operator">Parking Operator (Basement Terminal Check-In &amp; Tariff)</option>
                  <option value="super_admin">Super Admin (Full Administrative Complex Authority)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Default Login Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={staffForm.password}
                    onChange={(e) => {
                      setStaffForm({ ...staffForm, password: e.target.value });
                      setFormErrors((p) => ({ ...p, password: undefined }));
                    }}
                    className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono font-bold ${
                      formErrors.password ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                </div>
                {formErrors.password && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{formErrors.password}</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-amber-400 text-xs font-bold uppercase tracking-wider shadow-md shadow-slate-900/10 transition-all flex items-center gap-1.5"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Register Account
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Created Credentials Confirmation Dialog */}
      {createdCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-emerald-200 overflow-hidden">
            <div className="p-6 bg-gradient-to-br from-slate-900 to-slate-950 text-white border-b border-emerald-500/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold uppercase tracking-wide">
                    Account Created Successfully!
                  </h3>
                  <p className="text-xs text-emerald-300">Staff credentials ready for immediate login</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-500 uppercase text-[10px]">Staff Member</span>
                  <span className="font-extrabold text-slate-900">{createdCredentials.name}</span>
                </div>

                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-500 uppercase text-[10px]">Role / Workspace</span>
                  {getRoleBadge(createdCredentials.role)}
                </div>

                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-500 uppercase text-[10px]">Login Email</span>
                  <span className="font-mono font-bold text-slate-900">{createdCredentials.email}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-500 uppercase text-[10px]">Password</span>
                  <span className="font-mono font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    {createdCredentials.password}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyCredentials(
                      `Total Office Center ERP Credentials:\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}\nRole: ${createdCredentials.role}`
                    )
                  }
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  {copied ? 'Copied to Clipboard!' : 'Copy Credentials'}
                </button>

                <button
                  type="button"
                  onClick={() => logout()}
                  className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out to Test
                </button>
              </div>

              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider transition-all"
              >
                Done / Back to Staff List
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
