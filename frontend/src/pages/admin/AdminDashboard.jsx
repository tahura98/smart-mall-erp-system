import React, { useState } from 'react';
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
import InvoicePrintModal from '../../components/common/InvoicePrintModal';
import {
  LayoutDashboard,
  Layers,
  FileCheck,
  Receipt,
  FileSpreadsheet,
  Wrench,
  Car,
  Users,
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
            { id: 'maintenance', label: 'Maintenance', icon: Wrench },
            { id: 'parking', label: 'Basement Parking', icon: Car },
            ...(isSuperAdmin ? [{ id: 'staff', label: 'Staff & RBAC', icon: Users }] : []),
          ],
        },
      ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top Architectural Header (Hidden on Print) */}
      <div className="print:hidden">
        <Header currentSection={currentTab} onNavigate={setCurrentTab} />
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col print:p-0 print:max-w-full">
        {/* Grouped Navigation Tabs Bar (Hidden on Print) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-2 mb-6 shadow-sm flex flex-wrap items-center gap-3 overflow-x-auto print:hidden">
          {navGroups.map((grp, gIdx) => (
            <div
              key={grp.group}
              className={`flex items-center gap-1 ${
                gIdx > 0 ? 'pl-3 border-l border-slate-200' : ''
              }`}
            >
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 mr-1.5 hidden xl:inline">
                {grp.group}
              </span>
              {grp.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentTab(item.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-slate-900 text-amber-400 shadow-md shadow-slate-900/10'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Tab Content Display */}
        <main className="flex-1">
          {currentTab === 'overview' && (
            <AdminOverview
              onNavigate={setCurrentTab}
              onSelectInvoice={(inv) => setActivePrintInvoice(inv)}
            />
          )}

          {currentTab === 'directory' && <AdminDirectory />}

          {currentTab === 'leases' && <AdminLeases />}

          {currentTab === 'billing' && (
            <AdminBilling
              onSelectInvoice={(inv) => setActivePrintInvoice(inv)}
            />
          )}

          {currentTab === 'reports' && <AdminReports />}

          {currentTab === 'maintenance' && <AdminMaintenance />}

          {currentTab === 'parking' && <AdminParking />}

          {currentTab === 'staff' && <AdminStaff />}
        </main>
      </div>

      {/* Printable Invoice / Money Receipt Modal */}
      {activePrintInvoice && (
        <InvoicePrintModal
          invoice={activePrintInvoice}
          onClose={() => setActivePrintInvoice(null)}
        />
      )}
    </div>
  );
}
