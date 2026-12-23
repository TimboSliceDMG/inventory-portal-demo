import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, MessageSquare, Pencil, Plus, Search } from 'lucide-react';
import type { Asset } from '../../types/inventory';
import { StatusBadge } from '../ui/StatusBadge';

interface AssetsTabProps {
  assets: Asset[];
  isAdmin: boolean;
  onCheckOut: (asset: Asset) => void;
  onCheckIn: (asset: Asset) => void;
  onEdit: (asset: Asset) => void;
  onAddNew: () => void;
  onAskAboutItem?: (asset: Asset) => void;
}

export const AssetsTab: React.FC<AssetsTabProps> = ({
  assets,
  isAdmin,
  onCheckOut,
  onCheckIn,
  onEdit,
  onAddNew,
  onAskAboutItem,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in' | 'out'>('all');

  const categories = useMemo(() => {
    const set = new Set(assets.map((a) => a.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (category !== 'All' && a.category !== category) return false;
      if (statusFilter !== 'all' && a.loan_status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.asset_number.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.loanee.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q)
      );
    });
  }, [assets, search, category, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Single Assets</h1>
          <p className="mt-1 text-sm text-slate-400">
            Event gear, tablecloths, AV equipment, and individually tracked items ({assets.length} total).
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />
            Add Single Asset
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:min-w-[240px] sm:max-w-md sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search asset #, title, loanee, or notes..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-200 focus:border-sky-500 focus:outline-none sm:w-auto"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1 sm:flex sm:items-center sm:gap-1.5">
          {(['all', 'in', 'out'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                statusFilter === f ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f === 'all' ? 'All' : f === 'in' ? 'In Stock' : 'Checked Out'}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {filtered.map((asset) => (
          <div
            key={asset.asset_id}
            className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-block rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-sky-300">
                  {asset.asset_number}
                </span>
                <h3 className="mt-1.5 text-sm font-bold text-white">{asset.title}</h3>
                <p className="text-xs text-slate-400">{asset.category}</p>
              </div>
              <StatusBadge status={asset.loan_status} />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3 text-xs">
              <div>
                <div className="text-[11px] text-slate-500">Loanee</div>
                <div className="font-semibold text-slate-200">{asset.loanee || 'CoreSync'}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Customs / Value</div>
                <div className="text-slate-300">
                  {asset.hs_code ? `HS ${asset.hs_code} ` : ''}
                  {asset.declared_value_usd > 0 ? `$${asset.declared_value_usd.toFixed(2)}` : '-'}
                </div>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-slate-500">Condition</span>
              <StatusBadge status={asset.asset_status_label} />
            </div>

            {asset.notes && (
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{asset.notes}</p>
            )}

            {isAdmin ? (
              <div className="mt-3 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                {asset.loan_status === 'in' ? (
                  <button
                    type="button"
                    onClick={() => onCheckOut(asset)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600/90 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" /> Check Out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCheckIn(asset)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600/90 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" /> Check In
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(asset)}
                  className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white"
                  title="Edit asset"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            ) : (
              onAskAboutItem && (
                <div className="mt-3 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => onAskAboutItem(asset)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 py-2 text-xs font-semibold text-slate-300 hover:border-sky-500/40 hover:text-sky-300"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Ask CoreSync about {asset.asset_number}
                  </button>
                </div>
              )
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
            No matching single assets.
          </div>
        )}
      </div>

      {/* Desktop & Tablet Table (md+) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-lg md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3">Asset #</th>
                <th className="px-4 py-3">Title &amp; Notes</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Loanee</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Customs / Value</th>
                {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((asset) => (
                <tr key={asset.asset_id} className="transition hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-sky-300">
                    {asset.asset_number}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{asset.title}</div>
                    {asset.notes && <div className="text-[11px] text-slate-400">{asset.notes}</div>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">{asset.category}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={asset.loan_status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-200">{asset.loanee || 'CoreSync'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={asset.asset_status_label} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {asset.hs_code ? <div className="font-mono text-slate-300">HS {asset.hs_code}</div> : null}
                    <div>{asset.declared_value_usd > 0 ? `$${asset.declared_value_usd.toFixed(2)}` : '-'}</div>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {asset.loan_status === 'in' ? (
                          <button
                            type="button"
                            onClick={() => onCheckOut(asset)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-600/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-500"
                          >
                            <ArrowUpRight className="h-3 w-3" /> Out
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onCheckIn(asset)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            <ArrowDownLeft className="h-3 w-3" /> In
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit(asset)}
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                          title="Edit asset"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-400">No matching single assets.</div>
        )}
      </div>
    </div>
  );
};
