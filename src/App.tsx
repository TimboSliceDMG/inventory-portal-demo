import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  Database,
  FileDown,
  Menu,
  MessageSquare,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import { AssetsTab } from './components/tabs/AssetsTab';
import { BulkInventoryTab } from './components/tabs/BulkInventoryTab';
import { ChecklistsFormsTab } from './components/tabs/ChecklistsFormsTab';
import { EventCalendarTab } from './components/tabs/EventCalendarTab';
import { KitsTab } from './components/tabs/KitsTab';
import { ShipmentsTab } from './components/tabs/ShipmentsTab';
import { AuthModal } from './components/ui/AuthModal';
import { CheckOutModal } from './components/ui/CheckOutModal';
import { ContactAdminModal } from './components/ui/ContactAdminModal';
import { ItemEditModal } from './components/ui/ItemEditModal';
import { ReportModal } from './components/ui/ReportModal';
import { SetPasswordModal } from './components/ui/SetPasswordModal';
import { Sidebar } from './components/ui/Sidebar';
import { SignInGate } from './components/ui/SignInGate';
import { TeamAccessModal } from './components/ui/TeamAccessModal';
import { useInventoryStore } from './hooks/useInventoryStore';
import { isChestModel } from './lib/reportExport';
import type {
  Asset,
  BulkInventoryItem,
  ContactContext,
  Kit,
  PortalTab,
} from './types/inventory';

type ActiveCheckModal =
  | {
      mode: 'check_out' | 'check_in';
      targetType: 'kit' | 'asset';
      targetId: string;
      targetName: string;
      currentLoanee?: string;
    }
  | null;

type ActiveEditModal =
  | { kind: 'kit'; item: Kit | null; defaultType?: string }
  | { kind: 'asset'; item: Asset | null }
  | { kind: 'bulk'; item: BulkInventoryItem | null }
  | null;

export const App: React.FC = () => {
  const store = useInventoryStore();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('coresync_demo_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeTab, setActiveTab] = useState<PortalTab>('chest_models');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('coresync_demo_theme', theme);
    } catch {
      // Ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#f1f5fa' : '#061329');
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [checkModal, setCheckModal] = useState<ActiveCheckModal>(null);
  const [editModal, setEditModal] = useState<ActiveEditModal>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [contactModal, setContactModal] = useState<{ open: boolean; context: ContactContext | null }>({
    open: false,
    context: null,
  });
  const mainRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!mainRef.current) return;
      gsap.fromTo(
        mainRef.current,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }
      );
    },
    { dependencies: [activeTab] }
  );

  const chestModels = useMemo(() => store.kits.filter(isChestModel), [store.kits]);
  const standardKits = useMemo(() => store.kits.filter((k) => !isChestModel(k)), [store.kits]);

  const restockAlerts = useMemo(
    () =>
      store.bulkInventory.filter(
        (b) => b.reorder_level > 0 && b.qty_available <= b.reorder_level
      ).length,
    [store.bulkInventory]
  );

  const overdueLoans = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return store.shipments.filter(
      (s) => !s.actual_return_date && s.expected_return_date && s.expected_return_date < today
    ).length;
  }, [store.shipments]);

  const reportPayload = useMemo(
    () => ({
      organization: store.organization,
      kits: store.kits,
      assets: store.assets,
      bulkInventory: store.bulkInventory,
      shipments: store.shipments,
      generatedBy:
        store.profile?.full_name ||
        store.profile?.email ||
        (store.isAdmin ? 'CoreSync Logistics Admin' : `${store.organization.name} Client Portal`),
    }),
    [
      store.organization,
      store.kits,
      store.assets,
      store.bulkInventory,
      store.shipments,
      store.profile,
      store.isAdmin,
    ]
  );

  const openContact = (context: ContactContext | null = null) => {
    setContactModal({ open: true, context });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (contactModal.open) {
        setContactModal({ open: false, context: null });
      } else if (showTeamModal) {
        setShowTeamModal(false);
      } else if (showReportModal) {
        setShowReportModal(false);
      } else if (showAuthModal) {
        setShowAuthModal(false);
      } else if (editModal) {
        setEditModal(null);
      } else if (checkModal) {
        setCheckModal(null);
      } else if (mobileNavOpen) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    contactModal.open,
    showTeamModal,
    showReportModal,
    showAuthModal,
    editModal,
    checkModal,
    mobileNavOpen,
  ]);

  // Loading state while verifying initial Supabase session
  if (store.isSupabaseConfigured && !store.authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-300">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-700 border-t-sky-400" />
        <p className="mt-3 text-xs font-medium text-slate-400">Loading CoreSync Portal...</p>
      </div>
    );
  }

  // Branded Sign-In Gate when Supabase is configured and user is not authenticated
  if (store.isSupabaseConfigured && !store.profile) {
    return (
      <SignInGate
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignIn={store.signIn}
        onRequestReset={store.requestPasswordReset}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        organization={store.organization}
        activeRole={store.activeRole}
        isSupabaseConfigured={store.isSupabaseConfigured}
        profile={store.profile}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onSwitchPreviewRole={store.setPreviewRole}
        onOpenReport={() => setShowReportModal(true)}
        onOpenContact={() => openContact(null)}
        onOpenTeam={() => setShowTeamModal(true)}
        onOpenAuth={() => setShowAuthModal(true)}
        onSignOut={() => void store.signOut()}
        counts={{
          chestModels: chestModels.length,
          kits: standardKits.length,
          bulkItems: store.bulkInventory.length,
          restockAlerts,
          assets: store.assets.length,
          shipments: store.shipments.length,
          overdueLoans,
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Accent Bar */}
        <div className="NovaMed-accent-bar h-1 w-full shrink-0" />

        {/* Interactive Portfolio Demo Banner */}
        <div className="border-b border-sky-500/20 bg-sky-500/10 px-4 py-1.5 text-center text-[11px] font-medium text-sky-200 sm:px-6">
          <span className="font-semibold text-sky-300">Interactive Portfolio Demo:</span>{' '}
          Sanitized fictional dataset (CoreSync Logistics + NovaMed Devices) with no login required. Switch between{' '}
          <span className="font-semibold text-white">CoreSync Admin</span> and{' '}
          <span className="font-semibold text-emerald-300">NovaMed View</span> in the sidebar.
        </div>

        {/* Compact Sticky Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/90 px-4 py-2.5 backdrop-blur-md sm:px-6 lg:py-3">
          <div className="flex min-w-0 items-center gap-2.5 text-xs">
            {/* Mobile/Tablet Hamburger */}
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Mobile Brand Mark */}
            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-white">CoreSync Portal</div>
                <div className="truncate text-[10px] text-sky-400">
                  {store.isAdmin ? 'CoreSync Admin' : `${store.organization.name} Portal`}
                </div>
              </div>
            </div>

            {/* Desktop Role & PO Pill */}
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 font-semibold lg:inline-flex ${
                store.isAdmin
                  ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              {store.isAdmin ? (
                <>
                  <Shield className="h-3.5 w-3.5" /> CoreSync Admin
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5" /> {store.organization.name} Client Portal
                </>
              )}
            </span>
            <span className="hidden text-slate-500 xl:inline">
              CoreSync Hub, Allentown PA
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 sm:px-3"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-sky-400" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
            {store.isSupabaseConfigured && store.isAdmin && (
              <button
                type="button"
                disabled={store.loading}
                onClick={() => void store.importSeedToSupabase()}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50 md:inline-flex"
                title="Upsert latest Demo Dataset snapshot into Supabase"
              >
                <Database className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden xl:inline">Import Snapshot</span>
              </button>
            )}
            {!store.isSupabaseConfigured && (
              <button
                type="button"
                onClick={store.resetLocalDemoData}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200 md:inline-flex"
                title="Reset local preview edits back to fictional demo dataset"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Reset</span>
              </button>
            )}
            {store.isAdmin && (
              <button
                type="button"
                onClick={() => setShowTeamModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 sm:px-3"
                title="Manage NovaMed & Admin users"
              >
                <Users className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden sm:inline">Team</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openContact(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 sm:px-3"
              title="Send a question directly to CoreSync Admin email"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Ask CoreSync</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 sm:px-3 lg:hidden"
              title="Download Excel or PDF Report"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Report</span>
            </button>
          </div>
        </header>

        {/* Mobile Quick Tab Bar (below top bar so bottom stays clear of Netlify badge) */}
        <nav
          aria-label="Mobile quick navigation"
          className="sticky top-[57px] z-10 flex items-center gap-1.5 overflow-x-auto border-b border-slate-800/80 bg-slate-950/95 px-3 py-2 backdrop-blur-md lg:hidden"
        >
          {(
            [
              { id: 'chest_models', label: 'Chest Models' },
              { id: 'kits', label: 'Kits' },
              { id: 'inventory', label: 'Inventory' },
              { id: 'assets', label: 'Assets' },
              { id: 'shipments', label: 'FedEx' },
              { id: 'calendar', label: 'Events' },
              { id: 'checklists', label: 'Forms' },
            ] as Array<{ id: PortalTab; label: string }>
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border border-[#c82b43]/70 bg-[#a52337]/30 text-white shadow-sm'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Main Active Tab View */}
        <main
          ref={mainRef}
          className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-20 sm:px-6 lg:px-8 lg:py-6"
        >
          {activeTab === 'chest_models' && (
            <KitsTab
              title="Chest Models"
              subtitle="Track silicone chest model availability, current assignments, and shipment status."
              kits={chestModels}
              isAdmin={store.isAdmin}
              syncingFedEx={store.syncingFedEx}
              defaultKitType="Silicone Chest Model"
              onCheckOut={(kit) =>
                setCheckModal({
                  mode: 'check_out',
                  targetType: 'kit',
                  targetId: kit.kit_id,
                  targetName: kit.name,
                })
              }
              onCheckIn={(kit) =>
                setCheckModal({
                  mode: 'check_in',
                  targetType: 'kit',
                  targetId: kit.kit_id,
                  targetName: kit.name,
                  currentLoanee: kit.current_loanee,
                })
              }
              onEdit={(kit) => setEditModal({ kind: 'kit', item: kit })}
              onAddNew={() =>
                setEditModal({ kind: 'kit', item: null, defaultType: 'Silicone Chest Model' })
              }
              onSyncTracking={(nums) => void store.syncFedExTracking(nums)}
              onAskAboutItem={(kit) =>
                openContact({
                  itemRef: `${kit.kit_code} - ${kit.name}`,
                  defaultSubject: `Question about ${kit.kit_code}`,
                })
              }
            />
          )}

          {activeTab === 'kits' && (
            <KitsTab
              title="Kits"
              subtitle="Wet lab kits, surgical instrument sets, leak test kits, and event display cases."
              kits={standardKits}
              isAdmin={store.isAdmin}
              syncingFedEx={store.syncingFedEx}
              defaultKitType="Wet Lab Kit"
              onCheckOut={(kit) =>
                setCheckModal({
                  mode: 'check_out',
                  targetType: 'kit',
                  targetId: kit.kit_id,
                  targetName: kit.name,
                })
              }
              onCheckIn={(kit) =>
                setCheckModal({
                  mode: 'check_in',
                  targetType: 'kit',
                  targetId: kit.kit_id,
                  targetName: kit.name,
                  currentLoanee: kit.current_loanee,
                })
              }
              onEdit={(kit) => setEditModal({ kind: 'kit', item: kit })}
              onAddNew={() => setEditModal({ kind: 'kit', item: null, defaultType: 'Wet Lab Kit' })}
              onSyncTracking={(nums) => void store.syncFedExTracking(nums)}
              onAskAboutItem={(kit) =>
                openContact({
                  itemRef: `${kit.kit_code} - ${kit.name}`,
                  defaultSubject: `Question about ${kit.kit_code}`,
                })
              }
            />
          )}

          {activeTab === 'inventory' && (
            <BulkInventoryTab
              items={store.bulkInventory}
              isAdmin={store.isAdmin}
              onAdjustQty={(id, delta) => void store.adjustBulkQty(id, delta)}
              onEdit={(item) => setEditModal({ kind: 'bulk', item })}
              onAddNew={() => setEditModal({ kind: 'bulk', item: null })}
            />
          )}

          {activeTab === 'assets' && (
            <AssetsTab
              assets={store.assets}
              isAdmin={store.isAdmin}
              onCheckOut={(asset) =>
                setCheckModal({
                  mode: 'check_out',
                  targetType: 'asset',
                  targetId: asset.asset_id,
                  targetName: asset.title,
                })
              }
              onCheckIn={(asset) =>
                setCheckModal({
                  mode: 'check_in',
                  targetType: 'asset',
                  targetId: asset.asset_id,
                  targetName: asset.title,
                  currentLoanee: asset.loanee,
                })
              }
              onEdit={(asset) => setEditModal({ kind: 'asset', item: asset })}
              onAddNew={() => setEditModal({ kind: 'asset', item: null })}
              onAskAboutItem={(asset) =>
                openContact({
                  itemRef: `${asset.asset_number} - ${asset.title}`,
                  defaultSubject: `Question about ${asset.asset_number}`,
                })
              }
            />
          )}

          {activeTab === 'shipments' && (
            <ShipmentsTab
              shipments={store.shipments}
              kits={store.kits}
              assets={store.assets}
              bulkInventory={store.bulkInventory}
              eventPacks={store.eventPacks}
              isAdmin={store.isAdmin}
              syncingFedEx={store.syncingFedEx}
              onSyncFedEx={(nums) => void store.syncFedExTracking(nums)}
              onQuickCheckInKit={(kitId) => {
                const kit = store.kits.find((k) => k.kit_id === kitId);
                if (!kit) return;
                setCheckModal({
                  mode: 'check_in',
                  targetType: 'kit',
                  targetId: kit.kit_id,
                  targetName: kit.name,
                  currentLoanee: kit.current_loanee,
                });
              }}
              onQuickCheckInAsset={(assetId) => {
                const asset = store.assets.find((a) => a.asset_id === assetId);
                if (!asset) return;
                setCheckModal({
                  mode: 'check_in',
                  targetType: 'asset',
                  targetId: asset.asset_id,
                  targetName: asset.title,
                  currentLoanee: asset.loanee,
                });
              }}
              onCreateEventPack={store.createEventPack}
              onCheckInEventPack={store.checkInEventPack}
              onNotify={store.notify}
            />
          )}

          {activeTab === 'calendar' && (
            <EventCalendarTab isAdmin={store.isAdmin} onNotify={store.notify} />
          )}

          {activeTab === 'checklists' && (
            <ChecklistsFormsTab
              organization={store.organization}
              isAdmin={store.isAdmin}
              onNotify={store.notify}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {checkModal && (
        <CheckOutModal
          mode={checkModal.mode}
          targetType={checkModal.targetType}
          targetId={checkModal.targetId}
          targetName={checkModal.targetName}
          currentLoanee={checkModal.currentLoanee}
          onClose={() => setCheckModal(null)}
          onCheckOut={store.checkOutItem}
          onCheckIn={store.checkInItem}
        />
      )}

      {editModal && (
        <ItemEditModal
          target={editModal}
          orgId={store.organization.org_id}
          onClose={() => setEditModal(null)}
          onSaveKit={store.saveKit}
          onSaveAsset={store.saveAsset}
          onSaveBulk={store.saveBulkItem}
        />
      )}

      {showReportModal && (
        <ReportModal payload={reportPayload} onClose={() => setShowReportModal(false)} />
      )}

      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} onSignIn={store.signIn} />
      )}

      {showTeamModal && store.isAdmin && (
        <TeamAccessModal
          currentUserId={store.profile?.id ?? null}
          orgId={store.organization.org_id}
          orgName={store.organization.name}
          managerCcEmail={store.managerCcEmail}
          isSupabaseConfigured={store.isSupabaseConfigured}
          getAccessToken={store.getAccessToken}
          onSaveManagerCc={store.saveManagerCcEmail}
          onNotify={store.notify}
          onClose={() => setShowTeamModal(false)}
        />
      )}

      {contactModal.open && (
        <ContactAdminModal
          profile={store.profile}
          organizationName={store.organization.name}
          defaultCcEmail={store.managerCcEmail}
          isAdmin={store.isAdmin}
          onSaveDefaultCc={store.saveManagerCcEmail}
          context={contactModal.context}
          onNotify={store.notify}
          onClose={() => setContactModal({ open: false, context: null })}
        />
      )}

      {store.needsPasswordSetup && store.profile && (
        <SetPasswordModal
          onSavePassword={store.updatePassword}
          onDismiss={store.dismissPasswordSetup}
        />
      )}

      {/* Toast Notification */}
      {store.toast && (
        <div className="fixed right-4 bottom-20 left-4 z-50 mx-auto max-w-md rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-2xl md:right-5 md:bottom-5 md:left-auto">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                store.toast.tone === 'success'
                  ? 'bg-emerald-400'
                  : store.toast.tone === 'error'
                  ? 'bg-rose-400'
                  : 'bg-sky-400'
              }`}
            />
            <span>{store.toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
