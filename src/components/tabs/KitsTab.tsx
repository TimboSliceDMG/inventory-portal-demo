import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import type { Kit } from '../../types/inventory';
import { StatusBadge } from '../ui/StatusBadge';

interface KitsTabProps {
  title: string;
  subtitle: string;
  kits: Kit[];
  isAdmin: boolean;
  syncingFedEx: boolean;
  defaultKitType: string;
  onCheckOut: (kit: Kit) => void;
  onCheckIn: (kit: Kit) => void;
  onEdit: (kit: Kit) => void;
  onAddNew: () => void;
  onSyncTracking: (trackingNumbers: string[]) => void;
  onAskAboutItem?: (kit: Kit) => void;
}

export const KitsTab: React.FC<KitsTabProps> = ({
  title,
  subtitle,
  kits,
  isAdmin,
  syncingFedEx,
  onCheckOut,
  onCheckIn,
  onEdit,
  onAddNew,
  onSyncTracking,
  onAskAboutItem,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in' | 'out'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kits.filter((k) => {
      if (statusFilter !== 'all' && k.loan_status !== statusFilter) return false;
      if (!q) return true;
      return (
        k.kit_code.toLowerCase().includes(q) ||
        k.name.toLowerCase().includes(q) ||
        k.current_loanee.toLowerCase().includes(q) ||
        k.last_tracking_number.toLowerCase().includes(q) ||
        k.notes.toLowerCase().includes(q)
      );
    });
  }, [kits, search, statusFilter]);

  const inCount = kits.filter((k) => k.loan_status === 'in').length;
  const outCount = kits.filter((k) => k.loan_status !== 'in').length;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500"
            >
              <Plus className="h-4 w-4" />
              Add {title === 'Chest Models' ? 'Chest Model' : 'Kit'}
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:max-w-lg">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total</div>
          <div className="mt-0.5 text-xl font-bold text-white">{kits.length}</div>
        </div>
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">In Stock</div>
          <div className="mt-0.5 text-xl font-bold text-emerald-300">{inCount}</div>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">Checked Out</div>
          <div className="mt-0.5 text-xl font-bold text-amber-300">{outCount}</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code, name, loanee, or FedEx #..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1 sm:flex sm:items-center sm:gap-1.5">
          {(['all', 'in', 'out'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition sm:py-1.5 ${
                statusFilter === f
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f === 'all' ? 'All' : f === 'in' ? 'In Stock' : 'Checked Out'}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((kit) => (
          <div
            key={kit.kit_id}
            className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg transition hover:border-slate-700"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-sky-300">
                    {kit.kit_code}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-white">{kit.name}</h3>
                  <p className="text-xs text-slate-400">{kit.kit_type}</p>
                </div>
                <StatusBadge status={kit.loan_status} />
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-3 text-xs text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <User className="h-3.5 w-3.5" /> Holder / Loanee
                  </span>
                  <span className="font-semibold text-white">{kit.current_loanee || 'CoreSync'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <MapPin className="h-3.5 w-3.5" /> Facility
                  </span>
                  <span>{kit.storage_location || 'CoreSync Hub 60227'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Condition</span>
                  <StatusBadge status={kit.condition_status} />
                </div>

                {kit.last_tracking_number && (
                  <div className="mt-2 rounded-xl border border-slate-800 bg-slate-950/80 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">FedEx Tracking</span>
                      {kit.last_carrier_status && <StatusBadge status={kit.last_carrier_status} />}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <a
                        href={`https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(kit.last_tracking_number)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-sky-400 hover:text-sky-300 hover:underline"
                      >
                        {kit.last_tracking_number}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        disabled={syncingFedEx}
                        onClick={() => onSyncTracking([kit.last_tracking_number])}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                        title="Refresh FedEx status"
                      >
                        <RefreshCw className={`h-3 w-3 ${syncingFedEx ? 'animate-spin' : ''}`} />
                        Refresh
                      </button>
                    </div>
                  </div>
                )}

                {kit.notes && (
                  <p className="pt-1 text-[11px] leading-relaxed text-slate-400">{kit.notes}</p>
                )}
              </div>
            </div>

            {isAdmin ? (
              <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                {kit.loan_status === 'in' ? (
                  <button
                    type="button"
                    onClick={() => onCheckOut(kit)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600/90 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-500"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Check Out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCheckIn(kit)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600/90 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    Check In
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(kit)}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                  title="Edit details"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            ) : (
              onAskAboutItem && (
                <div className="mt-4 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => onAskAboutItem(kit)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-sky-500/40 hover:bg-sky-500/10 hover:text-sky-300"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Ask CoreSync about {kit.kit_code}
                  </button>
                </div>
              )
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
          No matching items found.
        </div>
      )}
    </div>
  );
};
