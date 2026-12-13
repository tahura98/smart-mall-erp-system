import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../../components/common/Header';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { formatBDT, formatDateTime } from '../../utils/formatters';
import { extractApiErrors } from '../../utils/validators';
import {
  Car,
  Search,
  Printer,
  X,
  CreditCard,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Layers,
  Calendar,
  FileSpreadsheet,
  Plus,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastBanner from '../../components/common/ToastBanner';
import RecentAlertsWidget from '../../components/common/RecentAlertsWidget';
import {
  StaggerGrid,
  HoverCard,
  AnimatedNumber,
  MotionModal,
  PageTransition,
} from '../../components/common/MotionPrimitives';
import { EASE_SMOOTH, GENTLE_SPRING, TABLE_FADE } from '../../utils/motionConfig';

export default function ParkingDashboard() {
  const { user } = useAuth();
  const plateInputRef = useRef(null);
  const [live, setLive] = useState(null);
  const [logs, setLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [submittingShift, setSubmittingShift] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [entryError, setEntryError] = useState('');

  const [entryForm, setEntryForm] = useState({
    metro: 'Dhaka Metro',
    series: 'Ga',
    number: '',
    vehicle_type: 'Car',
    basement_zone: 'Basement 1 - Zone A',
  });

  const [checkoutTarget, setCheckoutTarget] = useState(null);
  const [checkoutCalculation, setCheckoutCalculation] = useState(null);
  const [lostTokenTarget, setLostTokenTarget] = useState(null);
  const [processingLost, setProcessingLost] = useState(false);

  const [lastIssuedToken, setLastIssuedToken] = useState(null);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Parked');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [liveRes, logsRes, notifRes] = await Promise.allSettled([
        api.get('/parking/live'),
        api.get('/parking/logs'),
        api.get('/notifications'),
      ]);
      if (liveRes.status === 'fulfilled') setLive(liveRes.value.data || null);
      if (logsRes.status === 'fulfilled') {
        setLogs(logsRes.value.data?.parking_logs?.data || logsRes.value.data?.parking_logs || []);
      }
      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value.data?.notifications || []);
      }
    } catch (err) {
      console.error(err);
      notify('error', 'Could not load live parking terminal data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitShiftReport = async () => {
    setSubmittingShift(true);
    try {
      const res = await api.post('/parking/shift-report');
      notify('success', res.data?.message || 'Shift handover report sent to Super Admin.');
      fetchData();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Failed to log shift report.');
    } finally {
      setSubmittingShift(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const notify = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleVehicleEntry = async (e) => {
    e.preventDefault();
    const platePart = entryForm.number.trim();
    if (!platePart || platePart.length < 2) {
      setEntryError('Enter a valid plate number (e.g. 11-2233).');
      notify('error', 'Please enter the vehicle registration number (e.g. 11-2233).');
      return;
    }
    setEntryError('');

    const fullRegNo = `${entryForm.metro}-${entryForm.series}-${platePart}`;

    try {
      const res = await api.post('/parking/entry', {
        vehicle_reg_no: fullRegNo,
        vehicle_type: entryForm.vehicle_type,
        basement_zone: entryForm.basement_zone,
      });

      const tokenData = res.data?.parking_log;
      notify('success', `Token #${tokenData?.token_no} issued for ${fullRegNo}.`);
      setLastIssuedToken(tokenData);

      setEntryForm({ ...entryForm, number: '' });
      fetchData();
    } catch (err) {
      const { message } = extractApiErrors(err, 'Error processing vehicle check-in.');
      setEntryError(message);
      notify('error', message);
    }
  };

  const handleOpenCheckout = async (log) => {
    setCheckoutTarget(log);
    try {
      const res = await api.get(`/parking/calculate/${log.id}`);
      setCheckoutCalculation(res.data);
    } catch (err) {
      notify('error', 'Error calculating parking tariff.');
    }
  };

  const handleConfirmCheckout = async () => {
    if (!checkoutTarget) return;
    try {
      const res = await api.post(`/parking/checkout/${checkoutTarget.id}`);
      notify('success', `Vehicle ${checkoutTarget.vehicle_reg_no} checked out. Fee: ৳${res.data?.parking_log?.fee_bdt}`);
      setCheckoutTarget(null);
      setCheckoutCalculation(null);
      fetchData();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Error completing checkout.');
    }
  };

  const handleConfirmLostToken = async () => {
    if (!lostTokenTarget) return;
    setProcessingLost(true);
    try {
      await api.post(`/parking/lost-token/${lostTokenTarget.id}`);
      notify('success', `Token ${lostTokenTarget.token_no} marked Lost. ৳500 fine billed.`);
      setLostTokenTarget(null);
      setCheckoutTarget(null);
      setCheckoutCalculation(null);
      fetchData();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Error recording lost token.');
    } finally {
      setProcessingLost(false);
    }
  };

  const filteredLogs = logs.filter((l) => {
    const matchStatus = !filterStatus || l.status === filterStatus;
    const matchSearch =
      !search ||
      l.token_no?.toLowerCase().includes(search.toLowerCase()) ||
      l.vehicle_reg_no?.toLowerCase().includes(search.toLowerCase()) ||
      l.basement_zone?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const sidebarItems = [
    { id: 'Parked', label: 'Currently Parked', icon: Clock },
    { id: 'Exited', label: 'Exited Vehicles', icon: CheckCircle2 },
    { id: 'Lost Token', label: 'Lost Tokens', icon: ShieldAlert },
    { id: '', label: 'All Gate History', icon: Layers },
  ];

  const capacityTotal = Number(live?.capacity || 20);
  const currentlyParkedCount = Number(live?.currently_parked || 0);
  const capacityPct = Math.min(100, Math.round((currentlyParkedCount / capacityTotal) * 100));
  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header currentSection="parking" onNavigate={() => setFilterStatus('Parked')} />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        {/* Executive Parking Sidebar */}
        <aside className="lg:w-60 shrink-0">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-sm lg:sticky lg:top-24 space-y-3">
            <div className="hidden lg:block px-3 py-2 rounded-xl bg-slate-900 text-white">
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                Gate Control
              </span>
              <span className="text-xs font-extrabold">Parking Terminal</span>
            </div>
            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = filterStatus === item.id;
                return (
                  <motion.button
                    key={item.id || 'all'}
                    whileTap={{ scale: 0.98 }}
                    transition={GENTLE_SPRING}
                    onClick={() => setFilterStatus(item.id)}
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

        {/* Main Terminal Body */}
        <PageTransition className="flex-1 min-w-0 space-y-6">
          {/* Welcome & Live Gate Operations Banner */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: EASE_SMOOTH }}
            className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl relative overflow-hidden"
          >
            <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[10px] font-extrabold uppercase tracking-widest">
                    Basement Parking Operator
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    {todayFormatted}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      capacityPct >= 90
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {capacityPct}% Bay Capacity Used
                  </span>
                </div>
                <h2 className="text-2xl font-black tracking-tight text-white">
                  Welcome, {user?.name || 'Gate Operator'}
                </h2>
                <p className="text-xs text-slate-400">
                  Real-time RFID token issuance, basement zone tracking, and tariff settlement terminal.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => plateInputRef.current?.focus()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/15"
                >
                  <Plus className="w-4 h-4" />
                  Log Vehicle
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleSubmitShiftReport}
                  disabled={submittingShift}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                  {submittingShift ? 'Logging Shift...' : 'Log Shift Report'}
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* Live Counters Banner */}
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <HoverCard className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 shadow-md">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 block mb-1">
                Currently Parked
              </span>
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-black">
                  <AnimatedNumber value={currentlyParkedCount} />
                </div>
                <span className="text-xs text-slate-400">/ {capacityTotal} bays</span>
              </div>
              <div className="mt-2.5 w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    capacityPct >= 90 ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            </HoverCard>

            <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                Today&apos;s Tariff Collections
              </span>
              <div className="text-2xl font-black text-emerald-600">
                <AnimatedNumber value={live?.today_revenue_bdt || 0} formatter={(v) => formatBDT(v)} />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Settled upon vehicle exit</p>
            </HoverCard>

            <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Vehicle Type Breakdown
              </span>
              <div className="text-xs font-bold text-slate-800 mt-1 space-y-1">
                <div className="flex justify-between">
                  <span>Cars:</span> <strong>{live?.breakdown_by_type?.Car || 0}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Motorbikes:</span> <strong>{live?.breakdown_by_type?.Bike || 0}</strong>
                </div>
                <div className="flex justify-between">
                  <span>SUVs:</span> <strong>{live?.breakdown_by_type?.SUV || 0}</strong>
                </div>
              </div>
            </HoverCard>

            <HoverCard className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Tariff Schedule (BDT)
              </span>
              <div className="text-[11px] text-slate-600 space-y-0.5 mt-1">
                <p>&bull; <strong>Car:</strong> ৳100 (2 hrs) + ৳50/hr</p>
                <p>&bull; <strong>Bike:</strong> ৳30 (2 hrs) + ৳10/hr</p>
                <p>&bull; <strong>SUV:</strong> ৳120 (2 hrs) + ৳60/hr</p>
                <p>&bull; <strong>Lost Token:</strong> ৳500 penalty</p>
              </div>
            </HoverCard>
          </StaggerGrid>

          {/* Check-In Terminal Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <Car className="w-5 h-5 text-amber-500" />
                  Vehicle Check-In &amp; Token Issuance Terminal
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bangladeshi Metro registration plate generator and automated RFID/Barcode token issuer.
                </p>
              </div>
            </div>

            <form onSubmit={handleVehicleEntry} noValidate className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Metro Authority</label>
                <select
                  value={entryForm.metro}
                  onChange={(e) => setEntryForm({ ...entryForm, metro: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="Dhaka Metro">Dhaka Metro</option>
                  <option value="Chattogram Metro">Chattogram Metro</option>
                  <option value="Sylhet Metro">Sylhet Metro</option>
                  <option value="Rajshahi Metro">Rajshahi Metro</option>
                  <option value="Khulna Metro">Khulna Metro</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Series</label>
                <select
                  value={entryForm.series}
                  onChange={(e) => setEntryForm({ ...entryForm, series: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="Ga">Ga (গা) - Private Car</option>
                  <option value="Gha">Gha (ঘ) - SUV / Jeep</option>
                  <option value="Kha">Kha (খ) - Microbus</option>
                  <option value="Ha">Ha (হ) - Motorbike</option>
                  <option value="La">La (ল) - Motorbike</option>
                  <option value="Cha">Cha (চ) - Microbus</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Number (XX-XXXX) *</label>
                <input
                  ref={plateInputRef}
                  type="text"
                  required
                  placeholder="e.g. 11-2233"
                  value={entryForm.number}
                  onChange={(e) => {
                    setEntryForm({ ...entryForm, number: e.target.value });
                    if (entryError) setEntryError('');
                  }}
                  className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono font-bold tracking-wider focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                    entryError ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200'
                  }`}
                />
                {entryError && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{entryError}</p>
                )}
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Vehicle Classification</label>
                <select
                  value={entryForm.vehicle_type}
                  onChange={(e) => setEntryForm({ ...entryForm, vehicle_type: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="Car">Sedan / Hatchback (Car)</option>
                  <option value="Bike">Motorcycle (Bike)</option>
                  <option value="SUV">SUV / 4x4 / Jeep</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Basement Zone</label>
                <select
                  value={entryForm.basement_zone}
                  onChange={(e) => setEntryForm({ ...entryForm, basement_zone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="Basement 1 - Zone A">Basement 1 - Zone A</option>
                  <option value="Basement 1 - Zone B">Basement 1 - Zone B</option>
                  <option value="Basement 2 - Zone A">Basement 2 - Zone A</option>
                  <option value="Basement 2 - Zone B">Basement 2 - Zone B</option>
                </select>
              </div>

              <div className="sm:col-span-5 flex justify-end mt-2">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold uppercase tracking-wider transition-all shadow-md"
                >
                  <Car className="w-4 h-4" /> Issue Gate Token &amp; Admit Vehicle
                </motion.button>
              </div>
            </form>
          </div>

          {/* Live Parking Table */}
          <div className="space-y-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Scan Token or Type Plate #..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                <strong>{filteredLogs.length}</strong> Vehicles in view
              </div>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-xs text-slate-500 font-bold uppercase tracking-wider">
                Loading Parking Terminal Records...
              </div>
            ) : filteredLogs.length === 0 ? (
              <EmptyState
                icon={Car}
                title="No Vehicles in Selected View"
                description="Use the check-in terminal above to register an arriving vehicle into the basement parking lot."
              />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Token No</th>
                        <th className="py-3 px-4">Number Plate</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Basement Zone</th>
                        <th className="py-3 px-4">Entry Timestamp</th>
                        <th className="py-3 px-4">Exit Timestamp</th>
                        <th className="py-3 px-4 text-right">Fee (৳)</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-right">Gate Action</th>
                      </tr>
                    </thead>
                    <AnimatePresence mode="wait">
                      <motion.tbody
                        key={`${filterStatus}-${search}`}
                        initial={TABLE_FADE.initial}
                        animate={TABLE_FADE.animate}
                        exit={TABLE_FADE.exit}
                        transition={TABLE_FADE.transition}
                        className="divide-y divide-slate-100"
                      >
                        {filteredLogs.map((log) => (
                          <tr
                            key={log.id}
                            className="hover:bg-slate-50/90 transition-colors duration-150"
                          >
                            <td className="py-3 px-4 font-mono font-bold text-slate-900">
                              {log.token_no}
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-slate-800">
                              {log.vehicle_reg_no}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                                {log.vehicle_type}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-700 font-medium">
                              {log.basement_zone}
                            </td>
                            <td className="py-3 px-4 text-slate-600 text-[11px]">
                              {formatDateTime(log.entry_time)}
                            </td>
                            <td className="py-3 px-4 text-slate-600 text-[11px]">
                              {log.exit_time ? formatDateTime(log.exit_time) : '—'}
                            </td>
                            <td className="py-3 px-4 text-right font-black text-slate-950">
                              {formatBDT(log.fee_bdt)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  log.status === 'Parked'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                    : log.status === 'Exited'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                                }`}
                              >
                                {log.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              {log.status === 'Parked' ? (
                                <motion.button
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() => handleOpenCheckout(log)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-[11px] uppercase tracking-wider transition-all shadow-sm"
                                >
                                  <CreditCard className="w-3.5 h-3.5" /> Check Out
                                </motion.button>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-semibold">Completed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </motion.tbody>
                    </AnimatePresence>
                  </table>
                </div>
              </div>
            )}
          </div>

          <RecentAlertsWidget
            title="Gate Alerts & Notifications"
            notifications={notifications}
            onSelectNotification={() => setFilterStatus('Parked')}
          />
        </PageTransition>
      </div>

      {/* MODAL: CHECKOUT & TARIFF CALCULATOR */}
      <MotionModal
        isOpen={Boolean(checkoutTarget && checkoutCalculation)}
        onClose={() => {
          setCheckoutTarget(null);
          setCheckoutCalculation(null);
        }}
        maxWidthClass="max-w-md"
      >
        {checkoutTarget && checkoutCalculation && (
          <>
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100 flex items-center gap-2">
                <Car className="w-4 h-4 text-amber-400" />
                Vehicle Exit &amp; Tariff Settlement
              </h3>
              <button
                onClick={() => setCheckoutTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Vehicle Info</span>
                <p className="text-base font-black text-slate-900 mt-0.5">
                  {checkoutCalculation.vehicle_reg_no}
                </p>
                <p className="text-slate-600">
                  {checkoutCalculation.vehicle_type} &bull; Token #{checkoutCalculation.token_no}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <span className="text-slate-500 block">Entry Time:</span>
                  <p className="font-bold text-slate-800">{formatDateTime(checkoutCalculation.entry_time)}</p>
                </div>
                <div>
                  <span className="text-slate-500 block">Total Duration:</span>
                  <p className="font-bold text-slate-800">{checkoutCalculation.duration_hours} Hours</p>
                </div>
              </div>

              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-center">
                <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">
                  Total Parking Fee Due
                </span>
                <div className="text-3xl font-black text-slate-950 mt-1">
                  {formatBDT(checkoutCalculation.estimated_fee_bdt)}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setLostTokenTarget(checkoutTarget)}
                  className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 flex items-center gap-1"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Lost Token (৳500)
                </motion.button>

                <div className="flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => setCheckoutTarget(null)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={handleConfirmCheckout}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase tracking-wider shadow-sm"
                  >
                    Collect &amp; Open Gate
                  </motion.button>
                </div>
              </div>
            </div>
          </>
        )}
      </MotionModal>

      {/* MODAL: TOKEN PRINT PREVIEW */}
      <MotionModal
        isOpen={Boolean(lastIssuedToken)}
        onClose={() => setLastIssuedToken(null)}
        maxWidthClass="max-w-sm"
      >
        {lastIssuedToken && (
          <>
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100 flex items-center gap-2">
                <Printer className="w-4 h-4 text-amber-400" />
                Parking Entry Token
              </h3>
              <button
                onClick={() => setLastIssuedToken(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 text-center text-xs space-y-4">
              <div>
                <h4 className="text-lg font-black text-slate-900 uppercase">Total Office Center</h4>
                <p className="text-[11px] text-slate-500 uppercase tracking-wider">Commercial Basement Parking</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Token Number</span>
                <p className="text-xl font-mono font-black text-slate-900 mt-0.5">{lastIssuedToken.token_no}</p>
                <div className="mt-3 pt-3 border-t border-slate-200 text-left space-y-1">
                  <p><strong>Plate:</strong> <span className="font-mono">{lastIssuedToken.vehicle_reg_no}</span></p>
                  <p><strong>Type:</strong> {lastIssuedToken.vehicle_type}</p>
                  <p><strong>Zone:</strong> {lastIssuedToken.basement_zone}</p>
                  <p><strong>Entry:</strong> {formatDateTime(lastIssuedToken.entry_time)}</p>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 italic">
                * Please retain token. Lost token fee is ৳500.00 standard penalty.
              </p>

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setLastIssuedToken(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold uppercase tracking-wider"
              >
                Done
              </motion.button>
            </div>
          </>
        )}
      </MotionModal>

      <ConfirmDialog
        open={Boolean(lostTokenTarget)}
        title="Confirm Lost Parking Token"
        message={
          lostTokenTarget
            ? `Mark Token ${lostTokenTarget.token_no} (${lostTokenTarget.vehicle_reg_no}) as Lost? A statutory ৳500.00 penalty fee will be applied.`
            : ''
        }
        confirmText="Apply ৳500 Penalty"
        variant="warning"
        loading={processingLost}
        onConfirm={handleConfirmLostToken}
        onCancel={() => setLostTokenTarget(null)}
      />
    </div>
  );
}
