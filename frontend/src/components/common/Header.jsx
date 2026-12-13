import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import { formatRelativeTime } from '../../utils/formatters';
import {
  Building2,
  LogOut,
  Bell,
  Receipt,
  Wrench,
  FileCheck,
  Layers,
  Car,
  Sparkles,
  CheckCheck,
  ChevronRight,
} from 'lucide-react';
import { GENTLE_SPRING, EASE_SMOOTH } from '../../utils/motionConfig';

const MODULE_META = {
  Billing: {
    icon: Receipt,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-100 text-emerald-700',
  },
  Maintenance: {
    icon: Wrench,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBg: 'bg-sky-100 text-sky-700',
  },
  Leases: {
    icon: FileCheck,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    iconBg: 'bg-amber-100 text-amber-700',
  },
  Units: {
    icon: Layers,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBg: 'bg-indigo-100 text-indigo-700',
  },
  Parking: {
    icon: Car,
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    iconBg: 'bg-purple-100 text-purple-700',
  },
  System: {
    icon: Sparkles,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    iconBg: 'bg-slate-200 text-slate-700',
  },
};

export default function Header({ onNavigate }) {
  const { user, logout, role, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data?.notifications || []);
      setUnreadCount(Number(res.data?.unread_count || 0));
    } catch {
      // Keep header silent on transient network errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 20000);
    const onRefresh = () => fetchNotifications();
    window.addEventListener('toc:notifications-refresh', onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('toc:notifications-refresh', onRefresh);
    };
  }, [isAuthenticated, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDrawerOpen(false);
      }
    };
    if (drawerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [drawerOpen]);

  const resolvePortalTarget = (actionUrl) => {
    const raw = String(actionUrl || '').replace(/^\//, '').toLowerCase();
    if (role === 'tenant') {
      if (raw.includes('invoice') || raw.includes('billing')) return 'invoices';
      if (raw.includes('ticket') || raw.includes('maint')) return 'tickets';
      return 'unit';
    }
    if (role === 'parking_operator') {
      return '';
    }
    if (raw.includes('billing') || raw.includes('invoice')) return 'billing';
    if (raw.includes('maint') || raw.includes('ticket')) return 'maintenance';
    if (raw.includes('lease')) return 'leases';
    if (raw.includes('unit') || raw.includes('dir') || raw.includes('floor')) return 'directory';
    if (raw.includes('park')) return 'parking';
    if (raw.includes('report')) return 'reports';
    if (raw.includes('audit')) return 'audit-logs';
    return role === 'accounts_officer' ? 'billing' : 'overview';
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        const res = await api.patch(`/notifications/${notif.id}/read`);
        if (typeof res.data?.unread_count === 'number') {
          setUnreadCount(res.data.unread_count);
        }
      } catch {
        // Ignore silent failure
      }
    }

    setDrawerOpen(false);
    if (onNavigate && notif.action_url) {
      onNavigate(resolvePortalTarget(notif.action_url));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore silent failure
    } finally {
      setMarkingAll(false);
    }
  };

  const getRoleBadge = () => {
    switch (role) {
      case 'super_admin':
        return { label: 'Super Admin', bg: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
      case 'accounts_officer':
        return { label: 'Accounts Officer', bg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
      case 'tenant':
        return { label: 'Tenant Account', bg: 'bg-sky-500/15 text-sky-400 border-sky-500/30' };
      case 'parking_operator':
        return { label: 'Parking Operator', bg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' };
      default:
        return { label: 'Portal User', bg: 'bg-slate-700 text-slate-300 border-slate-600' };
    }
  };

  const badge = getRoleBadge();

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-xl shadow-slate-950/20 print:hidden">
      <motion.div
        animate={{ backgroundPosition: ['0% 50%', '100% 50%'] }}
        transition={{ duration: 16, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        style={{ backgroundSize: '200% 100%' }}
        className="h-0.5 bg-gradient-to-r from-amber-700 via-amber-300 to-amber-700 w-full"
      />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 border border-amber-500/30 flex items-center justify-center shadow-lg shadow-black/40">
              <Building2 className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-wider text-white uppercase font-sans">
                  Total Office Center
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase tracking-widest">
                  ERP
                </span>
              </div>
              <p className="text-[11px] text-slate-400 tracking-wide hidden sm:block">
                Dhaka Premier Commercial Complex &amp; Mall System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Notification Bell + Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={GENTLE_SPRING}
                type="button"
                onClick={() => {
                  const next = !drawerOpen;
                  setDrawerOpen(next);
                  if (next) fetchNotifications();
                }}
                aria-label="Open notifications"
                className={`relative p-2.5 rounded-xl border transition-colors duration-200 ${
                  drawerOpen
                    ? 'bg-slate-800 border-amber-500/40 text-amber-400'
                    : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:text-amber-400 hover:border-slate-600'
                }`}
              >
                <Bell className="w-4 h-4" />
                <AnimatePresence>
                  {unreadCount > 0 && (
                    <motion.span
                      key="unread-badge"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={GENTLE_SPRING}
                      className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] flex items-center justify-center shadow-md ring-2 ring-slate-900"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              <AnimatePresence>
                {drawerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                    className="absolute right-0 mt-2.5 w-[340px] sm:w-[400px] rounded-2xl bg-white text-slate-800 shadow-2xl shadow-slate-950/30 border border-slate-200 overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-extrabold uppercase tracking-wider">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                            {unreadCount} Unread
                          </span>
                        )}
                      </div>

                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          disabled={markingAll}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 hover:text-amber-300 disabled:opacity-50 transition-colors"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="py-12 px-4 text-center text-slate-400">
                          <Bell className="w-7 h-7 mx-auto mb-2 opacity-40" />
                          <p className="text-xs font-bold text-slate-600">All Caught Up</p>
                          <p className="text-[11px] mt-0.5">
                            No notifications recorded for your role yet.
                          </p>
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          const meta = MODULE_META[notif.module] || MODULE_META.System;
                          const Icon = meta.icon;

                          return (
                            <button
                              key={notif.id}
                              type="button"
                              onClick={() => handleNotificationClick(notif)}
                              className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors duration-150 ${
                                notif.is_read
                                  ? 'bg-white hover:bg-slate-50'
                                  : 'bg-amber-50/55 hover:bg-amber-50/90'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBg}`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`inline-block px-1.5 py-0.2 rounded border text-[9px] font-bold uppercase ${meta.badgeClass}`}
                                  >
                                    {notif.module}
                                  </span>
                                  <span className="text-[10px] text-slate-400 whitespace-nowrap flex items-center gap-1.5">
                                    {!notif.is_read && (
                                      <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                                    )}
                                    {formatRelativeTime(notif.created_at)}
                                  </span>
                                </div>
                                <p className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">
                                  {notif.title}
                                </p>
                                <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-snug">
                                  {notif.message}
                                </p>
                              </div>

                              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-2" />
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-3 pl-2 sm:pl-4 border-l border-slate-800">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-white tracking-tight flex items-center justify-end gap-1.5">
                  {user?.name || 'Authorized User'}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center justify-end gap-1">
                  <span className={`inline-block px-1.5 py-0.2 rounded border text-[10px] font-semibold ${badge.bg}`}>
                    {badge.label}
                  </span>
                </div>
              </div>

              <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold text-sm shadow-inner">
                {user?.name?.charAt(0) || 'U'}
              </div>

              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={GENTLE_SPRING}
                onClick={logout}
                title="Sign out of TOC ERP"
                className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-colors duration-200"
              >
                <LogOut className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
