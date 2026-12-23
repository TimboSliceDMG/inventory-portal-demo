import React, { useMemo, useState } from 'react';
import { AlertTriangle, Minus, Pencil, Plus, Search } from 'lucide-react';
import type { BulkInventoryItem } from '../../types/inventory';
import { StatusBadge } from '../ui/StatusBadge';

interface BulkInventoryTabProps {
  items: BulkInventoryItem[];
  isAdmin: boolean;
  onAdjustQty: (bulkId: string, delta: number) => void;
  onEdit: (item: BulkInventoryItem) => void;
  onAddNew: () => void;
}

export const BulkInventoryTab: React.FC<BulkInventoryTabProps> = ({
  items,
  isAdmin,
  onAdjustQty,
  onEdit,
  onAddNew,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [alertsOnly, setAlertsOnly] = useState(false);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [items]);

  const restockCount = useMemo(
    () => items.filter((i) => i.reorder_level > 0 && i.qty_available <= i.reorder_level).length,
    [items]
  );

  const totalUnits = useMemo(
    () => items.reduce((sum, i) => sum + i.qty_available, 0),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (category !== 'All' && i.category !== category) return false;
      if (alertsOnly && !(i.reorder_level > 0 && i.qty_available <= i.reorder_level)) return false;
      if (!q) return true;
      return (
        i.item_name.toLowerCase().includes(q) ||
        i.item_code.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.notes.toLowerCase().includes(q)
      );
    });
  }, [items, search, category, alertsOnly]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Bulk Inventory</h1>
          <p className="mt-1 text-sm text-slate-400">
            Demo supplies, valves, sizers, banners, and consumables ({items.length} items, {totalUnits.toLocaleString()} units in stock).
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />
            Add Inventory Item
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:min-w-[240px] sm:max-w-md sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU code, item name, or category..."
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

        <button
          type="button"
          onClick={() => setAlertsOnly((v) => !v)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
            alertsOnly
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          Restock Alerts ({restockCount})
        </button>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {filtered.map((item) => {
          const isOut = item.reorder_level > 0 && item.qty_available === 0;
          const isLow =
            item.reorder_level > 0 &&
            item.qty_available > 0 &&
            item.qty_available <= item.reorder_level;
          const statusLabel = isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'OK';

          return (
            <div
              key={item.bulk_id}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">
                      {item.item_code}
                    </span>
                    <span className="text-[11px] text-slate-400">{item.category}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-white">{item.item_name}</h3>
                  {item.notes && (
                    <p className="mt-0.5 text-[11px] text-slate-400">{item.notes}</p>
                  )}
                </div>
                <StatusBadge status={statusLabel} />
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-3">
                <div className="text-xs">
                  <span className="text-slate-400">Available: </span>
                  <span className="text-base font-bold text-white">{item.qty_available}</span>
                  <span className="text-slate-500"> / {item.qty_total}</span>
                  {item.reorder_level > 0 && (
                    <span className="ml-2 text-[11px] text-slate-500">
                      (Min {item.reorder_level})
                    </span>
                  )}
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAdjustQty(item.bulk_id, -1)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                      title="Decrease available by 1"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustQty(item.bulk_id, 1)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                      title="Increase available by 1"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                      title="Edit SKU"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
            No matching inventory SKUs.
          </div>
        )}
      </div>

      {/* Desktop & Tablet Inventory Table (md+) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-lg md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3 text-center">Available / Total</th>
                <th className="px-4 py-3 text-center">Threshold</th>
                <th className="px-4 py-3">Stock Alert</th>
                {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((item) => {
                const isOut = item.reorder_level > 0 && item.qty_available === 0;
                const isLow = item.reorder_level > 0 && item.qty_available > 0 && item.qty_available <= item.reorder_level;
                const statusLabel = isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'OK';

                return (
                  <tr key={item.bulk_id} className="transition hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-sky-300">{item.item_code}</td>
                    <td className="px-4 py-3 text-xs text-slate-300">{item.category}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{item.item_name}</div>
                      {item.notes && <div className="text-[11px] text-slate-400">{item.notes}</div>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-bold text-white">{item.qty_available}</span>
                      <span className="text-xs text-slate-500"> / {item.qty_total}</span>
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-400">
                      {item.reorder_level}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={statusLabel} />
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onAdjustQty(item.bulk_id, -1)}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                            title="Decrease available by 1"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjustQty(item.bulk_id, 1)}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                            title="Increase available by 1"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="ml-1 rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                            title="Edit SKU"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-400">No matching inventory SKUs.</div>
        )}
      </div>
    </div>
  );
};
