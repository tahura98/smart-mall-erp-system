import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { formatDateTime } from '../../utils/formatters';
import ToastBanner from '../../components/common/ToastBanner';
import EmptyState from '../../components/common/EmptyState';
import { TABLE_FADE, GENTLE_SPRING } from '../../utils/motionConfig';
import { History, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const fetchLogs = async (page = 1) => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await api.get(`/audit-logs?page=${page}&limit=50`);
      const paginator = res.data?.audit_logs || {};
      setLogs(paginator.data || []);
      setMeta({
        current_page: paginator.current_page || 1,
        last_page: paginator.last_page || 1,
        total: paginator.total || 0,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load audit history.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, []);

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'super_admin':
        return 'bg-slate-900 text-amber-400 border-slate-800';
      case 'accounts_officer':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'tenant':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'parking_operator':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  const getActionBadgeClass = (action = '') => {
    if (action.includes('DELETED') || action.includes('TERMINATED') || action.includes('LOST')) {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (action.includes('PAID') || action.includes('PAYMENT') || action.includes('CREATED')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (action.includes('UPDATED') || action.includes('CHANGED') || action.includes('TOGGLED')) {
      return 'bg-amber-50 text-amber-800 border-amber-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-5">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Activity Audit History
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {meta.total} Events
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Clean chronological log of logins, billing settlements, leases, units, maintenance, and staff events.
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          transition={GENTLE_SPRING}
          type="button"
          onClick={() => fetchLogs(meta.current_page)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-amber-600 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </motion.button>
      </div>

      {/* Audit History Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin text-amber-500 mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider">Loading Audit History...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={History}
              title="No Activity Recorded Yet"
              description="System logins, invoice settlements, lease executions, and facility updates will appear here automatically."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 whitespace-nowrap">Date / Time</th>
                  <th className="py-3 px-4">User &amp; Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Description</th>
                </tr>
              </thead>
              <AnimatePresence mode="wait">
                <motion.tbody
                  key={`page-${meta.current_page}-${logs.length}`}
                  initial={TABLE_FADE.initial}
                  animate={TABLE_FADE.animate}
                  exit={TABLE_FADE.exit}
                  transition={TABLE_FADE.transition}
                  className="divide-y divide-slate-100"
                >
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/90 transition-colors duration-150 align-top"
                    >
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900 leading-tight">
                          {log.user_name || 'System'}
                        </div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${getRoleBadgeClass(
                            log.user_role
                          )}`}
                        >
                          {log.user_role || 'system'}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md border font-mono text-[10px] font-bold ${getActionBadgeClass(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 leading-relaxed">
                        {log.description}
                      </td>
                    </tr>
                  ))}
                </motion.tbody>
              </AnimatePresence>
            </table>
          </div>
        )}

        {meta.last_page > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page <strong>{meta.current_page}</strong> of <strong>{meta.last_page}</strong> ({meta.total} events)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={meta.current_page <= 1}
                onClick={() => fetchLogs(meta.current_page - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => fetchLogs(meta.current_page + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold transition-colors"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
