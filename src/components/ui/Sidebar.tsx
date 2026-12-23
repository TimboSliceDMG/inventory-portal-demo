import React from 'react';
import {
  Activity,
  Box,
  Boxes,
  CalendarDays,
  ClipboardCheck,
  FileDown,
  Layers,
  LogIn,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import type { Organization, PortalTab, UserProfile, UserRole } from '../../types/inventory';

interface SidebarProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  organization: Organization;
  activeRole: UserRole;
  isSupabaseConfigured: boolean;
  profile: UserProfile | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSwitchPreviewRole: (role: UserRole) => void;
  onOpenReport: () => void;
  onOpenContact: () => void;
  onOpenTeam: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  counts: {
    chestModels: number;
    kits: number;
    bulkItems: number;
    restockAlerts: number;
    assets: number;
    shipments: number;
    overdueLoans: number;
  };
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  organization,
  activeRole,
  isSupabaseConfigured,
  profile,
  mobileOpen,
  onCloseMobile,
  onSwitchPreviewRole,
  onOpenReport,
  onOpenContact,
  onOpenTeam,
  onOpenAuth,
  onSignOut,
  counts,
}) => {
  const isAdmin = activeRole === 'admin';

  const navItems: Array<{
    id: PortalTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: string | number;
    alert?: boolean;
  }> = [
    {
      id: 'chest_models',
      label: 'Chest Models',
      shortLabel: 'Chests',
      icon: <Activity className="h-4 w-4" />,
      badge: counts.chestModels,
    },
    {
      id: 'kits',
      label: 'Kits',
      shortLabel: 'Kits',
      icon: <Layers className="h-4 w-4" />,
      badge: counts.kits,
    },
    {
      id: 'inventory',
      label: 'Inventory',
      shortLabel: 'Stock',
      icon: <Boxes className="h-4 w-4" />,
      badge: counts.restockAlerts > 0 ? `${counts.restockAlerts} low` : counts.bulkItems,
      alert: counts.restockAlerts > 0,
    },
    {
      id: 'assets',
      label: 'Single Assets',
      shortLabel: 'Assets',
      icon: <Box className="h-4 w-4" />,
      badge: counts.assets,
    },
    {
      id: 'shipments',
      label: 'Shipments & FedEx',
      shortLabel: 'FedEx',
      icon: <Truck className="h-4 w-4" />,
      badge: counts.overdueLoans > 0 ? `${counts.overdueLoans} overdue` : counts.shipments,
      alert: counts.overdueLoans > 0,
    },
    {
      id: 'calendar',
      label: 'Event Calendar',
      shortLabel: 'Events',
      icon: <CalendarDays className="h-4 w-4" />,
    },
    {
      id: 'checklists',
      label: 'Checklists & Forms',
      shortLabel: 'Forms',
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
  ];

  const handleNavClick = (tab: PortalTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900/95 backdrop-blur">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-extrabold tracking-tight text-white shadow-inner">
            CS
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-white">
              CoreSync Logistics
            </div>
            <div className="truncate text-xs text-sky-400">
              {organization.name} Client Portal
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role Switcher / Auth Status */}
      <div className="border-b border-slate-800/80 px-4 py-3">
        {!isSupabaseConfigured ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Interactive Demo Mode</span>
              <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                Interactive Demo
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => onSwitchPreviewRole('admin')}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition ${
                  activeRole === 'admin'
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                CoreSync Admin
              </button>
              <button
                type="button"
                onClick={() => onSwitchPreviewRole('client')}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition ${
                  activeRole === 'client'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                NovaMed View
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">
                {profile ? profile.full_name || profile.email : 'Not signed in'}
              </div>
              <div className="text-[11px] text-slate-400">
                {profile
                  ? activeRole === 'admin'
                    ? 'CoreSync Administrator'
                    : `${organization.name} Member`
                  : 'Sign in to access your inventory'}
              </div>
            </div>
            {profile ? (
              <button
                type="button"
                onClick={onSignOut}
                className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                active
                  ? 'border border-[#c82b43]/50 bg-[#a52337]/20 text-white shadow-sm'
                  : 'border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    item.alert
                      ? 'bg-amber-500/20 text-amber-300'
                      : active
                      ? 'bg-sky-500/25 text-sky-200'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="space-y-2.5 border-t border-slate-800/80 p-4 pb-14 lg:pb-4">
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenTeam();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white"
          >
            <Users className="h-4 w-4 text-sky-400" />
            Team &amp; User Access
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenContact();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/20"
        >
          <MessageSquare className="h-4 w-4" />
          Contact CoreSync Admin
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenReport();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a52337] to-[#c82b43] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#a52337]/30 transition hover:from-[#b8283e] hover:to-[#dc354e]"
        >
          <FileDown className="h-4 w-4" />
          Download Report
        </button>
        <p className="text-center text-[11px] text-slate-500">
          Excel (.xlsx) &amp; Printable PDF
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-72 lg:shrink-0 lg:border-r lg:border-slate-800/80">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-slate-800 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
