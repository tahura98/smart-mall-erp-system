import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../../components/common/Header';
import { useAuth } from '../../context/AuthContext';
import AdminOverview from './AdminOverview';
import AdminDirectory from './AdminDirectory';
import AdminLeases from './AdminLeases';
import AdminBilling from './AdminBilling';
import AdminReports from './AdminReports';
import AdminMaintenance from './AdminMaintenance';
import AdminParking from './AdminParking';
import AdminStaff from './AdminStaff';
import AdminAuditLogs from './AdminAuditLogs';
import InvoicePrintModal from '../../components/common/InvoicePrintModal';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { GENTLE_SPRING } from '../../utils/motionConfig';
import {
  LayoutDashboard,
  Layers,
  FileCheck,
  Receipt,
  FileSpreadsheet,
  Wrench,
  Car,
  Users,
  ShieldCheck,
  History,
} from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  const isAccountsOfficer = user?.role === 'accounts_officer';
  const [currentTab, setCurrentTab] = useState(isAccountsOfficer ? 'billing' : 'overview');
  const [activePrintInvoice, setActivePrintInvoice] = useState(null);

  const navGroups = isAccountsOfficer
    ? [
        {
          group: 'Finance & Reporting',
          items: [
            { id: 'billing', label: 'Billing & Finance', icon: Receipt },
            { id: 'reports', label: 'Management Reports', icon: FileSpreadsheet },
          ],
        },
        {
          group: 'Operations',
          items: [
            { id: 'overview', label: 'Overview Metrics', icon: LayoutDashboard },
            { id: 'directory', label: 'Space & Floors', icon: Layers },
            { id: 'leases', label: 'Tenants & Leases', icon: FileCheck },
            { id: 'maintenance', label: 'Maintenance Desk', icon: Wrench },
          ],
        },
      ]
    : [
        {
          group: 'Core & Spaces',
          items: [
            { id: 'overview', label: 'Executive Portal', icon: LayoutDashboard },
            { id: 'directory', label: 'Space & Floors', icon: Layers },
            { id: 'leases', label: 'Tenants & Leases', icon: FileCheck },
          ],
        },
        {
          group: 'Finance & Reporting',
          items: [
            { id: 'billing', label: 'Billing & Utilities', icon: Receipt },
            { id: 'reports', label: 'Management Reports', icon: FileSpreadsheet },
          ],
        },
        {
          group: 'Facility & Admin',
          items: [
            { id: 'maintenance', label: 'Maintenance Desk', icon: Wrench },
            { id: 'parking', label: 'Basement Parking', icon: Car },
            ...(isSuperAdmin
              ? [
                  { id: 'staff', label: 'Staff & RBAC', icon: Users },
                  { id: 'audit-logs', label: 'Audit Logs', icon: History },
                ]
              : []),
          ],
        },
      ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden print:overflow-visible">
      {/* Top Architectural Header (Hidden on Print) */}
      <div className="print:hidden">
        <Header currentSection={currentTab} onNavigate={setCurrentTab} />
      </div>

      {/* Main Executive Shell: Sidebar + Content */}
      <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col lg:flex-row gap-6 print:p-0 print:max-w-full print:block">
        {/* Executive Sidebar Navigation (Desktop Vertical / Mobile Horizontal) */}
        <aside className="lg:w-64 shrink-0 print:hidden">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-sm lg:sticky lg:top-24 space-y-5">
            <div className="hidden lg:flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 text-white">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                  {isAccountsOfficer ? 'Finance Workspace' : 'Command Workspace'}
                </span>
                <span className="text-xs font-extrabold tracking-tight">
                  {isAccountsOfficer ? 'Accounts Officer' : 'Super Admin'}
                </span>
              </div>
              <ShieldCheck className="w-4 h-4 text-amber-400" />
            </div>

            <nav className="flex lg:flex-col gap-4 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {navGroups.map((grp) => (
                <div key={grp.group} className="flex lg:flex-col gap-1 shrink-0">
                  <span className="hidden lg:block px-3 mb-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {grp.group}
                  </span>
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentTab === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        whileTap={{ scale: 0.98 }}
                        transition={GENTLE_SPRING}
                        onClick={() => setCurrentTab(item.id)}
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
                        <Icon
                          className={`relative z-10 w-4 h-4 shrink-0 transition-colors duration-200 ${
                            isActive ? 'text-amber-400' : 'text-slate-500'
                          }`}
                        />
                        <span className="relative z-10 transition-colors duration-200">{item.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </aside>

        {/* Active Portal Content */}
        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <PageTransition key={currentTab}>
              {currentTab === 'overview' && (
                <AdminOverview
                  onNavigate={setCurrentTab}
                  onSelectInvoice={(inv) => setActivePrintInvoice(inv)}
                />
              )}
              {currentTab === 'directory' && <AdminDirectory />}
              {currentTab === 'leases' && <AdminLeases />}
              {currentTab === 'billing' && (
                <AdminBilling onSelectInvoice={(inv) => setActivePrintInvoice(inv)} />
              )}
              {currentTab === 'reports' && <AdminReports />}
              {currentTab === 'maintenance' && <AdminMaintenance />}
              {currentTab === 'parking' && <AdminParking />}
              {currentTab === 'staff' && <AdminStaff />}
              {currentTab === 'audit-logs' && isSuperAdmin && <AdminAuditLogs />}
            </PageTransition>
          </AnimatePresence>
        </main>
      </div>

      {/* Printable Invoice / Money Receipt Modal */}
      <InvoicePrintModal
        invoice={activePrintInvoice}
        onClose={() => setActivePrintInvoice(null)}
      />
    </div>
  );
}
