import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  History,
  Receipt,
  Wrench,
  FileCheck,
  Layers,
  Car,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters';
import { AnimatedTabs } from './MotionPrimitives';

const MODULE_STYLES = {
  Billing: { icon: Receipt, bg: 'bg-emerald-100 text-emerald-700', tag: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Maintenance: { icon: Wrench, bg: 'bg-sky-100 text-sky-700', tag: 'bg-sky-50 text-sky-700 border-sky-200' },
  Leases: { icon: FileCheck, bg: 'bg-amber-100 text-amber-700', tag: 'bg-amber-50 text-amber-800 border-amber-200' },
  Units: { icon: Layers, bg: 'bg-indigo-100 text-indigo-700', tag: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  Parking: { icon: Car, bg: 'bg-purple-100 text-purple-700', tag: 'bg-purple-50 text-purple-700 border-purple-200' },
  System: { icon: Sparkles, bg: 'bg-slate-200 text-slate-700', tag: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export default function RecentAlertsWidget({
  notifications = [],
  auditLogs = [],
  onSelectNotification,
  onViewAllAudit,
  title = 'Recent Activity & Alerts',
}) {
  const hasAudit = Array.isArray(auditLogs) && auditLogs.length > 0;
  const [feedTab, setFeedTab] = useState('alerts');
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm transition-shadow hover:shadow-md flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" />
            {title}
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                {unreadCount} New
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Live cross-module alerts and operational activity trail.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasAudit && (
            <AnimatedTabs
              layoutId="recentAlertsFeedTabPill"
              variant="light"
              activeId={feedTab}
              onChange={setFeedTab}
              tabs={[
                { id: 'alerts', label: 'Role Alerts' },
                { id: 'history', label: 'Audit Trail' },
              ]}
            />
          )}
          {onViewAllAudit && (
            <button
              type="button"
              onClick={onViewAllAudit}
              className="text-xs font-bold text-amber-600 hover:text-amber-700 inline-flex items-center gap-1 hover:underline"
            >
              History <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {feedTab === 'alerts' || !hasAudit ? (
        notifications.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
            <Bell className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
            No role notifications recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.slice(0, 6).map((n) => {
              const style = MODULE_STYLES[n.module] || MODULE_STYLES.System;
              const Icon = style.icon;
              return (
                <motion.button
                  key={n.id}
                  type="button"
                  whileHover={{ x: 2 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => onSelectNotification && onSelectNotification(n)}
                  className={`w-full text-left py-3 px-2 rounded-xl flex items-start gap-3 transition-colors ${
                    n.is_read ? 'hover:bg-slate-50' : 'bg-amber-50/45 hover:bg-amber-50/80'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${style.bg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-1.5 py-0.2 rounded border text-[9px] font-bold uppercase ${style.tag}`}>
                        {n.module}
                      </span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        {!n.is_read && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">{n.title}</p>
                    <p className="text-[11px] text-slate-600 line-clamp-1">{n.message}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )
      ) : (
        <div className="divide-y divide-slate-100">
          {auditLogs.slice(0, 6).map((log) => (
            <div key={log.id} className="py-3 px-1 flex items-start justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                  <History className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-amber-400">
                      {log.action}
                    </span>
                    <span className="font-bold text-slate-800">{log.user_name || 'System'}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">{log.description}</p>
                </div>
              </div>
              <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                {formatRelativeTime(log.created_at)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
