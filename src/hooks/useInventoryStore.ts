import { useCallback, useEffect, useState } from 'react';
import {
  SEED_ASSETS,
  SEED_BULK_INVENTORY,
  SEED_KITS,
  SEED_ORGANIZATIONS,
  SEED_SHIPMENTS,
} from '../data/initialSeedData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Asset,
  BulkInventoryItem,
  EventPackShipment,
  FedExTrackResult,
  Kit,
  Organization,
  ShipmentLoan,
  UserProfile,
  UserRole,
} from '../types/inventory';
import type { EventPackReturnPayload } from '../components/ui/EventPackReturnModal';

const LOCAL_STORAGE_KEY = 'coresync_demo_v2_state';
const EVENT_PACKS_STORAGE_KEY = 'coresync_demo_v2_event_packs_v1';
const MANAGER_CC_STORAGE_KEY = 'coresync_demo_manager_cc_v1';

function loadManagerCc(): string {
  try {
    return localStorage.getItem(MANAGER_CC_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function loadEventPacks(): EventPackShipment[] {
  try {
    const raw = localStorage.getItem(EVENT_PACKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as EventPackShipment[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

interface StoredState {
  organizations: Organization[];
  kits: Kit[];
  assets: Asset[];
  bulkInventory: BulkInventoryItem[];
  shipments: ShipmentLoan[];
}

function loadLocalState(): StoredState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (parsed.kits && parsed.assets && parsed.bulkInventory) {
        return {
          organizations: parsed.organizations ?? SEED_ORGANIZATIONS,
          kits: parsed.kits,
          assets: parsed.assets,
          bulkInventory: parsed.bulkInventory,
          shipments: parsed.shipments ?? SEED_SHIPMENTS,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return {
    organizations: SEED_ORGANIZATIONS,
    kits: SEED_KITS,
    assets: SEED_ASSETS,
    bulkInventory: SEED_BULK_INVENTORY,
    shipments: SEED_SHIPMENTS,
  };
}

export interface CheckOutInput {
  targetType: 'kit' | 'asset';
  targetId: string;
  eventOrPurpose: string;
  recipientName: string;
  destinationCityState: string;
  shipDate: string;
  expectedReturnDate: string;
  carrier: string;
  trackingNumber: string;
  notes: string;
}

export interface CheckInInput {
  targetType: 'kit' | 'asset';
  targetId: string;
  conditionStatus: string;
  inspectionNotes: string;
  returnDate: string;
}

function createEmptyState(): StoredState {
  return {
    organizations: SEED_ORGANIZATIONS,
    kits: [],
    assets: [],
    bulkInventory: [],
    shipments: [],
  };
}

export function useInventoryStore() {
  const [data, setData] = useState<StoredState>(() =>
    isSupabaseConfigured ? createEmptyState() : loadLocalState()
  );
  const [eventPacks, setEventPacks] = useState<EventPackShipment[]>(() => loadEventPacks());
  const [localManagerCc, setLocalManagerCc] = useState<string>(() => loadManagerCc());
  const [loading, setLoading] = useState(false);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);
  const [syncingFedEx, setSyncingFedEx] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  // Auth & Role state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole>('admin');

  const activeRole: UserRole = isSupabaseConfigured
    ? (profile?.role ?? 'client')
    : previewRole;
  const isAdmin = activeRole === 'admin';
  const activeOrgId = profile?.org_id ?? 'NovaMed';
  const organization =
    data.organizations.find((o) => o.org_id === activeOrgId) ?? data.organizations[0] ?? SEED_ORGANIZATIONS[0];
  const managerCcEmail = (organization.manager_cc_email ?? '').trim() || localManagerCc;

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4200);
  }, []);

  // Persist local mode changes
  useEffect(() => {
    if (!isSupabaseConfigured) {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [data]);

  // Persist Event Packs locally
  useEffect(() => {
    try {
      localStorage.setItem(EVENT_PACKS_STORAGE_KEY, JSON.stringify(eventPacks));
    } catch {
      // Ignore storage quota errors
    }
  }, [eventPacks]);

  const fetchFromSupabase = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [orgsRes, kitsRes, assetsRes, bulkRes, shipsRes] = await Promise.all([
        supabase.from('organizations').select('*').order('name'),
        supabase.from('kits').select('*').order('kit_code'),
        supabase.from('assets').select('*').order('asset_number'),
        supabase.from('bulk_inventory').select('*').order('category').order('item_name'),
        supabase.from('shipments_loans').select('*').order('created_at', { ascending: false }),
      ]);

      if (orgsRes.error) throw orgsRes.error;
      if (kitsRes.error) throw kitsRes.error;
      if (assetsRes.error) throw assetsRes.error;
      if (bulkRes.error) throw bulkRes.error;
      if (shipsRes.error) throw shipsRes.error;

      setData({
        organizations: (orgsRes.data?.length ? orgsRes.data : SEED_ORGANIZATIONS) as Organization[],
        kits: (kitsRes.data ?? []) as Kit[],
        assets: (assetsRes.data ?? []) as Asset[],
        bulkInventory: (bulkRes.data ?? []) as BulkInventoryItem[],
        shipments: (shipsRes.data ?? []) as ShipmentLoan[],
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load Supabase inventory', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  // Listen for Supabase Auth sessions
  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthReady(true);
      return;
    }

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authLinkType = hashParams.get('type');
    if (authLinkType === 'invite' || authLinkType === 'recovery') {
      setNeedsPasswordSetup(true);
    }

    const loadSession = async () => {
      try {
        const { data: sessionData } = await client.auth.getSession();
        const user = sessionData.session?.user;
        if (!user) {
          setProfile(null);
          setData(createEmptyState());
          return;
        }
        const { data: prof } = await client
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (prof) {
          setProfile(prof as UserProfile);
        } else {
          setProfile({
            id: user.id,
            email: user.email ?? '',
            full_name: (user.user_metadata?.full_name as string) || user.email || 'User',
            role: 'client',
            org_id: 'NovaMed',
          });
        }
        await fetchFromSupabase();
      } finally {
        setAuthReady(true);
      }
    };

    void loadSession();
    const { data: sub } = client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setNeedsPasswordSetup(true);
      }
      void loadSession();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [fetchFromSupabase]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) return { error: 'Supabase is not configured in .env yet.' };
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      notify('Signed in successfully.', 'success');
      return { error: null };
    },
    [notify]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return { error: 'Supabase is not configured in .env yet.' };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (!supabase) return { error: 'Supabase is not configured in .env yet.' };
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      setNeedsPasswordSetup(false);
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      notify('Password updated. Welcome to the portal.', 'success');
      return { error: null };
    },
    [notify]
  );

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (!supabase) return null;
    const { data: sessionData } = await supabase.auth.getSession();
    return sessionData.session?.access_token ?? null;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
    setData(createEmptyState());
    notify('Signed out.', 'info');
  }, [notify]);

  // 1-Click Import Google Sheet Seed Data into Supabase
  const importSeedToSupabase = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setLoading(true);
    try {
      await supabase.from('organizations').upsert(SEED_ORGANIZATIONS, { onConflict: 'org_id' });
      await supabase.from('kits').upsert(SEED_KITS, { onConflict: 'kit_id' });
      await supabase.from('assets').upsert(SEED_ASSETS, { onConflict: 'asset_id' });
      await supabase.from('bulk_inventory').upsert(SEED_BULK_INVENTORY, { onConflict: 'bulk_id' });
      await supabase.from('shipments_loans').upsert(SEED_SHIPMENTS, { onConflict: 'shipment_id' });
      await fetchFromSupabase();
      notify('Imported all Demo Dataset inventory records into Supabase.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Seed import failed', 'error');
    } finally {
      setLoading(false);
    }
  }, [fetchFromSupabase, isAdmin, notify]);

  // Check-Out Kit or Asset
  const checkOutItem = useCallback(
    async (input: CheckOutInput) => {
      if (!isAdmin) return;
      const nowIso = new Date().toISOString();
      const shipmentId = `SHP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const trackingClean = input.trackingNumber.trim();
      const trackingUrl = trackingClean
        ? `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(trackingClean)}`
        : '';

      const newShipment: ShipmentLoan = {
        shipment_id: shipmentId,
        org_id: activeOrgId,
        kit_id: input.targetType === 'kit' ? input.targetId : null,
        asset_id: input.targetType === 'asset' ? input.targetId : null,
        action_type: 'check_out',
        event_or_purpose: input.eventOrPurpose.trim(),
        recipient_name: input.recipientName.trim(),
        destination_city_state: input.destinationCityState.trim(),
        ship_date: input.shipDate || nowIso.slice(0, 10),
        expected_return_date: input.expectedReturnDate || null,
        actual_return_date: null,
        carrier: input.carrier || 'FedEx',
        tracking_number: trackingClean,
        tracking_url: trackingUrl,
        carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
        carrier_eta: '',
        carrier_last_update: null,
        carrier_events: [],
        exception_notes: '',
        inspection_notes: input.notes.trim(),
        created_at: nowIso,
      };

      setData((prev) => ({
        ...prev,
        shipments: [newShipment, ...prev.shipments],
        kits:
          input.targetType === 'kit'
            ? prev.kits.map((k) =>
                k.kit_id === input.targetId
                  ? {
                      ...k,
                      loan_status: 'out',
                      current_loanee: input.recipientName.trim(),
                      last_tracking_number: trackingClean || k.last_tracking_number,
                      last_carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
                      updated_at: nowIso,
                    }
                  : k
              )
            : prev.kits,
        assets:
          input.targetType === 'asset'
            ? prev.assets.map((a) =>
                a.asset_id === input.targetId
                  ? {
                      ...a,
                      loan_status: 'out',
                      loanee: input.recipientName.trim(),
                      updated_at: nowIso,
                    }
                  : a
              )
            : prev.assets,
      }));

      if (supabase) {
        await supabase.from('shipments_loans').insert(newShipment);
        if (input.targetType === 'kit') {
          await supabase
            .from('kits')
            .update({
              loan_status: 'out',
              current_loanee: input.recipientName.trim(),
              last_tracking_number: trackingClean,
              last_carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
            })
            .eq('kit_id', input.targetId);
        } else {
          await supabase
            .from('assets')
            .update({
              loan_status: 'out',
              loanee: input.recipientName.trim(),
            })
            .eq('asset_id', input.targetId);
        }
      }

      notify(`Checked out ${input.targetId} to ${input.recipientName}.`, 'success');
    },
    [activeOrgId, isAdmin, notify]
  );

  // Check-In Kit or Asset
  const checkInItem = useCallback(
    async (input: CheckInInput) => {
      if (!isAdmin) return;
      const nowIso = new Date().toISOString();
      const returnDate = input.returnDate || nowIso.slice(0, 10);

      setData((prev) => ({
        ...prev,
        kits:
          input.targetType === 'kit'
            ? prev.kits.map((k) =>
                k.kit_id === input.targetId
                  ? {
                      ...k,
                      loan_status: 'in',
                      current_loanee: 'CoreSync',
                      condition_status: input.conditionStatus || 'Ready For Deployment',
                      updated_at: nowIso,
                    }
                  : k
              )
            : prev.kits,
        assets:
          input.targetType === 'asset'
            ? prev.assets.map((a) =>
                a.asset_id === input.targetId
                  ? {
                      ...a,
                      loan_status: 'in',
                      loanee: '',
                      asset_status_label: input.conditionStatus || 'Ready For Deployment',
                      updated_at: nowIso,
                    }
                  : a
              )
            : prev.assets,
        shipments: prev.shipments.map((s) => {
          const matches =
            (input.targetType === 'kit' && s.kit_id === input.targetId) ||
            (input.targetType === 'asset' && s.asset_id === input.targetId);
          if (matches && !s.actual_return_date) {
            return {
              ...s,
              actual_return_date: returnDate,
              inspection_notes: input.inspectionNotes || s.inspection_notes,
            };
          }
          return s;
        }),
      }));

      if (supabase) {
        if (input.targetType === 'kit') {
          await supabase
            .from('kits')
            .update({
              loan_status: 'in',
              current_loanee: 'CoreSync',
              condition_status: input.conditionStatus || 'Ready For Deployment',
            })
            .eq('kit_id', input.targetId);
          await supabase
            .from('shipments_loans')
            .update({
              actual_return_date: returnDate,
              inspection_notes: input.inspectionNotes,
            })
            .eq('kit_id', input.targetId)
            .is('actual_return_date', null);
        } else {
          await supabase
            .from('assets')
            .update({
              loan_status: 'in',
              loanee: '',
              asset_status_label: input.conditionStatus || 'Ready For Deployment',
            })
            .eq('asset_id', input.targetId);
          await supabase
            .from('shipments_loans')
            .update({
              actual_return_date: returnDate,
              inspection_notes: input.inspectionNotes,
            })
            .eq('asset_id', input.targetId)
            .is('actual_return_date', null);
        }
      }

      notify(`Checked in ${input.targetId} (${input.conditionStatus}).`, 'success');
    },
    [isAdmin, notify]
  );

  // Upsert Kit / Chest Model
  const saveKit = useCallback(
    async (kit: Kit) => {
      if (!isAdmin) return;
      const updated = { ...kit, updated_at: new Date().toISOString() };
      setData((prev) => {
        const exists = prev.kits.some((k) => k.kit_id === updated.kit_id);
        return {
          ...prev,
          kits: exists
            ? prev.kits.map((k) => (k.kit_id === updated.kit_id ? updated : k))
            : [...prev.kits, updated],
        };
      });
      if (supabase) {
        await supabase.from('kits').upsert(updated, { onConflict: 'kit_id' });
      }
      notify(`Saved ${updated.kit_code}.`, 'success');
    },
    [isAdmin, notify]
  );

  // Upsert Single Asset
  const saveAsset = useCallback(
    async (asset: Asset) => {
      if (!isAdmin) return;
      const updated = { ...asset, updated_at: new Date().toISOString() };
      setData((prev) => {
        const exists = prev.assets.some((a) => a.asset_id === updated.asset_id);
        return {
          ...prev,
          assets: exists
            ? prev.assets.map((a) => (a.asset_id === updated.asset_id ? updated : a))
            : [...prev.assets, updated],
        };
      });
      if (supabase) {
        await supabase.from('assets').upsert(updated, { onConflict: 'asset_id' });
      }
      notify(`Saved asset ${updated.asset_number}.`, 'success');
    },
    [isAdmin, notify]
  );

  // Upsert Bulk Inventory Item
  const saveBulkItem = useCallback(
    async (item: BulkInventoryItem) => {
      if (!isAdmin) return;
      const updated = { ...item, updated_at: new Date().toISOString() };
      setData((prev) => {
        const exists = prev.bulkInventory.some((b) => b.bulk_id === updated.bulk_id);
        return {
          ...prev,
          bulkInventory: exists
            ? prev.bulkInventory.map((b) => (b.bulk_id === updated.bulk_id ? updated : b))
            : [...prev.bulkInventory, updated],
        };
      });
      if (supabase) {
        await supabase.from('bulk_inventory').upsert(updated, { onConflict: 'bulk_id' });
      }
      notify(`Updated ${updated.item_name}.`, 'success');
    },
    [isAdmin, notify]
  );

  // Save default Client Manager CC email(s) for Ask CoreSync requests
  const saveManagerCcEmail = useCallback(
    async (emails: string) => {
      if (!isAdmin) return;
      const cleaned = emails.trim();
      setLocalManagerCc(cleaned);
      try {
        localStorage.setItem(MANAGER_CC_STORAGE_KEY, cleaned);
      } catch {
        // Ignore storage errors
      }
      setData((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) =>
          o.org_id === activeOrgId ? { ...o, manager_cc_email: cleaned } : o
        ),
      }));
      if (supabase) {
        // Persist to Supabase organizations table if manager_cc_email column is present
        await supabase
          .from('organizations')
          .update({ manager_cc_email: cleaned })
          .eq('org_id', activeOrgId);
      }
      notify(
        cleaned
          ? `Saved default client manager CC: ${cleaned}`
          : 'Cleared default client manager CC.',
        'success'
      );
    },
    [activeOrgId, isAdmin, notify]
  );

  // Quick quantity adjust (+1 / -1) for Bulk Inventory
  const adjustBulkQty = useCallback(
    async (bulkId: string, delta: number) => {
      if (!isAdmin) return;
      const target = data.bulkInventory.find((b) => b.bulk_id === bulkId);
      if (!target) return;
      const nextAvail = Math.max(0, target.qty_available + delta);
      const nextTotal = Math.max(nextAvail, target.qty_total + (delta > 0 && nextAvail > target.qty_total ? delta : 0));
      await saveBulkItem({
        ...target,
        qty_available: nextAvail,
        qty_total: nextTotal,
      });
    },
    [data.bulkInventory, isAdmin, saveBulkItem]
  );

  // Create Multi-Item Event Pack Shipment (Kits + Assets + Bulk Inventory under one FedEx tracking number)
  const createEventPack = useCallback(
    async (pack: EventPackShipment) => {
      if (!isAdmin) return;
      const nowIso = new Date().toISOString();
      const trackingClean = pack.outbound_tracking.trim();
      const trackingUrl = trackingClean
        ? `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(trackingClean)}`
        : '';

      const bulkDeductions = new Map<string, number>();
      pack.bulk_lines.forEach((line) => {
        if (line.qty_out > 0) {
          bulkDeductions.set(line.bulk_id, (bulkDeductions.get(line.bulk_id) ?? 0) + line.qty_out);
        }
      });

      const createdShipments: ShipmentLoan[] = [];
      pack.kit_ids.forEach((kitId) => {
        createdShipments.push({
          shipment_id: `SHP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          org_id: activeOrgId,
          kit_id: kitId,
          asset_id: null,
          action_type: 'check_out',
          event_or_purpose: `${pack.event_name} (Event Pack ${pack.pack_id})`,
          recipient_name: pack.recipient_name,
          destination_city_state: pack.destination,
          ship_date: pack.ship_date,
          expected_return_date: pack.expected_return_date,
          actual_return_date: null,
          carrier: pack.carrier || 'FedEx',
          tracking_number: trackingClean,
          tracking_url: trackingUrl,
          carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
          carrier_eta: '',
          carrier_last_update: null,
          carrier_events: [],
          exception_notes: '',
          inspection_notes: pack.notes,
          created_at: nowIso,
        });
      });

      pack.asset_ids.forEach((assetId) => {
        createdShipments.push({
          shipment_id: `SHP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          org_id: activeOrgId,
          kit_id: null,
          asset_id: assetId,
          action_type: 'check_out',
          event_or_purpose: `${pack.event_name} (Event Pack ${pack.pack_id})`,
          recipient_name: pack.recipient_name,
          destination_city_state: pack.destination,
          ship_date: pack.ship_date,
          expected_return_date: pack.expected_return_date,
          actual_return_date: null,
          carrier: pack.carrier || 'FedEx',
          tracking_number: trackingClean,
          tracking_url: trackingUrl,
          carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
          carrier_eta: '',
          carrier_last_update: null,
          carrier_events: [],
          exception_notes: '',
          inspection_notes: pack.notes,
          created_at: nowIso,
        });
      });

      if (createdShipments.length === 0) {
        createdShipments.push({
          shipment_id: `SHP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          org_id: activeOrgId,
          kit_id: null,
          asset_id: null,
          action_type: 'check_out',
          event_or_purpose: `${pack.event_name} (Event Pack ${pack.pack_id})`,
          recipient_name: pack.recipient_name,
          destination_city_state: pack.destination,
          ship_date: pack.ship_date,
          expected_return_date: pack.expected_return_date,
          actual_return_date: null,
          carrier: pack.carrier || 'FedEx',
          tracking_number: trackingClean,
          tracking_url: trackingUrl,
          carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
          carrier_eta: '',
          carrier_last_update: null,
          carrier_events: [],
          exception_notes: '',
          inspection_notes: pack.notes,
          created_at: nowIso,
        });
      }

      const bulkUpdatesForDb: Array<{ bulk_id: string; qty_available: number }> = [];

      setEventPacks((prev) => [pack, ...prev]);

      setData((prev) => {
        const nextBulk = prev.bulkInventory.map((b) => {
          const deduct = bulkDeductions.get(b.bulk_id);
          if (!deduct) return b;
          const nextAvail = Math.max(0, b.qty_available - deduct);
          bulkUpdatesForDb.push({ bulk_id: b.bulk_id, qty_available: nextAvail });
          return {
            ...b,
            qty_available: nextAvail,
            updated_at: nowIso,
          };
        });

        return {
          ...prev,
          shipments: [...createdShipments, ...prev.shipments],
          kits: prev.kits.map((k) =>
            pack.kit_ids.includes(k.kit_id)
              ? {
                  ...k,
                  loan_status: 'out',
                  current_loanee: pack.recipient_name,
                  last_tracking_number: trackingClean || k.last_tracking_number,
                  last_carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
                  updated_at: nowIso,
                }
              : k
          ),
          assets: prev.assets.map((a) =>
            pack.asset_ids.includes(a.asset_id)
              ? {
                  ...a,
                  loan_status: 'out',
                  loanee: pack.recipient_name,
                  updated_at: nowIso,
                }
              : a
          ),
          bulkInventory: nextBulk,
        };
      });

      if (supabase) {
        if (createdShipments.length > 0) {
          await supabase.from('shipments_loans').insert(createdShipments);
        }
        if (pack.kit_ids.length > 0) {
          await supabase
            .from('kits')
            .update({
              loan_status: 'out',
              current_loanee: pack.recipient_name,
              last_tracking_number: trackingClean,
              last_carrier_status: trackingClean ? 'Label Created' : 'Checked Out',
            })
            .in('kit_id', pack.kit_ids);
        }
        if (pack.asset_ids.length > 0) {
          await supabase
            .from('assets')
            .update({
              loan_status: 'out',
              loanee: pack.recipient_name,
            })
            .in('asset_id', pack.asset_ids);
        }
        for (const item of bulkUpdatesForDb) {
          await supabase
            .from('bulk_inventory')
            .update({ qty_available: item.qty_available })
            .eq('bulk_id', item.bulk_id);
        }
      }

      const bulkUnitTotal = pack.bulk_lines.reduce((sum, l) => sum + l.qty_out, 0);
      notify(
        `Event Pack ${pack.event_name} checked out (${pack.kit_ids.length} kits, ${pack.asset_ids.length} assets, ${bulkUnitTotal} bulk units).`,
        'success'
      );
    },
    [activeOrgId, isAdmin, notify]
  );

  // Check In Event Pack Return (restocks Bulk Inventory + returns Kits & Assets in one step)
  const checkInEventPack = useCallback(
    async (payload: EventPackReturnPayload) => {
      if (!isAdmin) return;
      const targetPack = eventPacks.find((p) => p.pack_id === payload.packId);
      if (!targetPack) return;

      const nowIso = new Date().toISOString();
      const returnDate = payload.returnDate || nowIso.slice(0, 10);

      setEventPacks((prev) =>
        prev.map((p) => {
          if (p.pack_id !== payload.packId) return p;
          return {
            ...p,
            status: 'returned',
            actual_return_date: returnDate,
            return_notes: payload.returnNotes,
            bulk_lines: p.bulk_lines.map((line) => ({
              ...line,
              qty_returned: payload.bulkReturnedQty[line.bulk_id] ?? line.qty_out,
            })),
          };
        })
      );

      const bulkRestocksForDb: Array<{ bulk_id: string; qty_available: number; qty_total: number }> = [];

      setData((prev) => {
        const nextBulk = prev.bulkInventory.map((b) => {
          const returnedQty = payload.bulkReturnedQty[b.bulk_id] ?? 0;
          if (returnedQty <= 0) return b;
          const nextAvail = b.qty_available + returnedQty;
          const nextTotal = Math.max(b.qty_total, nextAvail);
          bulkRestocksForDb.push({
            bulk_id: b.bulk_id,
            qty_available: nextAvail,
            qty_total: nextTotal,
          });
          return {
            ...b,
            qty_available: nextAvail,
            qty_total: nextTotal,
            updated_at: nowIso,
          };
        });

        return {
          ...prev,
          kits: prev.kits.map((k) =>
            payload.returnedKitIds.includes(k.kit_id)
              ? {
                  ...k,
                  loan_status: 'in',
                  current_loanee: 'CoreSync',
                  condition_status: payload.conditionStatus || 'Ready For Deployment',
                  updated_at: nowIso,
                }
              : k
          ),
          assets: prev.assets.map((a) =>
            payload.returnedAssetIds.includes(a.asset_id)
              ? {
                  ...a,
                  loan_status: 'in',
                  loanee: '',
                  asset_status_label: payload.conditionStatus || 'Ready For Deployment',
                  updated_at: nowIso,
                }
              : a
          ),
          bulkInventory: nextBulk,
          shipments: prev.shipments.map((s) => {
            if (s.actual_return_date) return s;
            const matchesPack =
              (s.kit_id && payload.returnedKitIds.includes(s.kit_id)) ||
              (s.asset_id && payload.returnedAssetIds.includes(s.asset_id)) ||
              (targetPack.outbound_tracking && s.tracking_number === targetPack.outbound_tracking) ||
              s.event_or_purpose.includes(targetPack.pack_id);
            if (!matchesPack) return s;
            return {
              ...s,
              actual_return_date: returnDate,
              inspection_notes: payload.returnNotes || s.inspection_notes,
            };
          }),
        };
      });

      if (supabase) {
        if (payload.returnedKitIds.length > 0) {
          await supabase
            .from('kits')
            .update({
              loan_status: 'in',
              current_loanee: 'CoreSync',
              condition_status: payload.conditionStatus || 'Ready For Deployment',
            })
            .in('kit_id', payload.returnedKitIds);
          await supabase
            .from('shipments_loans')
            .update({
              actual_return_date: returnDate,
              inspection_notes: payload.returnNotes,
            })
            .in('kit_id', payload.returnedKitIds)
            .is('actual_return_date', null);
        }
        if (payload.returnedAssetIds.length > 0) {
          await supabase
            .from('assets')
            .update({
              loan_status: 'in',
              loanee: '',
              asset_status_label: payload.conditionStatus || 'Ready For Deployment',
            })
            .in('asset_id', payload.returnedAssetIds);
          await supabase
            .from('shipments_loans')
            .update({
              actual_return_date: returnDate,
              inspection_notes: payload.returnNotes,
            })
            .in('asset_id', payload.returnedAssetIds)
            .is('actual_return_date', null);
        }
        for (const item of bulkRestocksForDb) {
          await supabase
            .from('bulk_inventory')
            .update({ qty_available: item.qty_available, qty_total: item.qty_total })
            .eq('bulk_id', item.bulk_id);
        }
      }

      const restockedUnits = Object.values(payload.bulkReturnedQty).reduce((sum, n) => sum + n, 0);
      notify(
        `Checked in ${targetPack.event_name}: ${payload.returnedKitIds.length} kits, ${payload.returnedAssetIds.length} assets, and ${restockedUnits} bulk units restocked.`,
        'success'
      );
    },
    [eventPacks, isAdmin, notify]
  );

  // Live FedEx Track API Sync (Manual Refresh)
  const syncFedExTracking = useCallback(
    async (trackingNumbers: string[]) => {
      const clean = Array.from(new Set(trackingNumbers.map((t) => t.trim()).filter(Boolean)));
      if (clean.length === 0) {
        notify('No FedEx tracking numbers found to sync.', 'info');
        return;
      }

      setSyncingFedEx(true);
      try {
        const res = await fetch('/api/fedex/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trackingNumbers: clean,
            persist: isSupabaseConfigured,
          }),
        });

        const payload = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
          results?: FedExTrackResult[];
        } | null;

        if (!res.ok || !payload?.ok) {
          throw new Error(
            payload?.error ||
              'FedEx endpoint unavailable. Run with `netlify dev` or deploy to Netlify with FEDEX_CLIENT_ID & FEDEX_CLIENT_SECRET.'
          );
        }

        const results = payload.results ?? [];
        const byNumber = new Map(results.map((r) => [r.trackingNumber, r]));

        setEventPacks((prev) =>
          prev.map((pack) => {
            const match =
              byNumber.get(pack.outbound_tracking) ||
              (pack.return_tracking ? byNumber.get(pack.return_tracking) : undefined);
            if (!match || match.error) return pack;
            return {
              ...pack,
              carrier_status: match.status,
              carrier_eta: match.estimatedDelivery ?? pack.carrier_eta,
            };
          })
        );

        setData((prev) => ({
          ...prev,
          shipments: prev.shipments.map((s) => {
            const match = byNumber.get(s.tracking_number);
            if (!match || match.error) return s;
            return {
              ...s,
              carrier_status: match.status,
              carrier_eta: match.estimatedDelivery ?? s.carrier_eta,
              carrier_last_update: match.lastUpdate,
              carrier_events: match.events,
            };
          }),
          kits: prev.kits.map((k) => {
            const match = byNumber.get(k.last_tracking_number);
            if (!match || match.error) return k;
            return {
              ...k,
              last_carrier_status: match.status,
              updated_at: match.lastUpdate,
            };
          }),
        }));

        const okCount = results.filter((r) => !r.error).length;
        notify(`FedEx synced ${okCount} of ${clean.length} tracking number(s).`, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'FedEx sync failed', 'error');
      } finally {
        setSyncingFedEx(false);
      }
    },
    [notify]
  );

  const resetLocalDemoData = useCallback(() => {
    if (isSupabaseConfigured) return;
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    setData({
      organizations: SEED_ORGANIZATIONS,
      kits: SEED_KITS,
      assets: SEED_ASSETS,
      bulkInventory: SEED_BULK_INVENTORY,
      shipments: SEED_SHIPMENTS,
    });
    notify('Reset local preview to latest Demo Dataset snapshot.', 'info');
  }, [notify]);

  return {
    organization,
    managerCcEmail,
    organizations: data.organizations,
    kits: data.kits,
    assets: data.assets,
    bulkInventory: data.bulkInventory,
    shipments: data.shipments,
    eventPacks,
    loading,
    authReady,
    needsPasswordSetup,
    dismissPasswordSetup: () => setNeedsPasswordSetup(false),
    syncingFedEx,
    toast,
    profile,
    activeRole,
    isAdmin,
    isSupabaseConfigured,
    previewRole,
    setPreviewRole,
    signIn,
    requestPasswordReset,
    updatePassword,
    getAccessToken,
    signOut,
    importSeedToSupabase,
    checkOutItem,
    checkInItem,
    saveKit,
    saveAsset,
    saveBulkItem,
    saveManagerCcEmail,
    adjustBulkQty,
    createEventPack,
    checkInEventPack,
    syncFedExTracking,
    resetLocalDemoData,
    notify,
  };
}
