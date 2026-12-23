import React, { useState } from 'react';
import { ArrowDownLeft, CheckSquare, Minus, Plus, Square, X } from 'lucide-react';
import type { Asset, EventPackShipment, Kit } from '../../types/inventory';

export interface EventPackReturnPayload {
  packId: string;
  returnDate: string;
  conditionStatus: string;
  returnNotes: string;
  returnedKitIds: string[];
  returnedAssetIds: string[];
  bulkReturnedQty: Record<string, number>;
}

interface EventPackReturnModalProps {
  pack: EventPackShipment;
  kits: Kit[];
  assets: Asset[];
  onConfirmReturn: (payload: EventPackReturnPayload) => Promise<void>;
  onClose: () => void;
}

export const EventPackReturnModal: React.FC<EventPackReturnModalProps> = ({
  pack,
  kits,
  assets,
  onConfirmReturn,
  onClose,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [returnDate, setReturnDate] = useState(today);
  const [conditionStatus, setConditionStatus] = useState('Ready For Deployment');
  const [returnNotes, setReturnNotes] = useState('');
  const [returnedKitIds, setReturnedKitIds] = useState<string[]>([...pack.kit_ids]);
  const [returnedAssetIds, setReturnedAssetIds] = useState<string[]>([...pack.asset_ids]);
  const [bulkReturnedQty, setBulkReturnedQty] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    pack.bulk_lines.forEach((line) => {
      map[line.bulk_id] = line.qty_out;
    });
    return map;
  });
  const [submitting, setSubmitting] = useState(false);

  const toggleKit = (id: string) => {
    setReturnedKitIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAsset = (id: string) => {
    setReturnedAssetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const setBulkQty = (bulkId: string, maxQty: number, nextQty: number) => {
    const clamped = Math.max(0, Math.min(maxQty, nextQty));
    setBulkReturnedQty((prev) => ({ ...prev, [bulkId]: clamped }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirmReturn({
        packId: pack.pack_id,
        returnDate,
        conditionStatus,
        returnNotes: returnNotes.trim(),
        returnedKitIds,
        returnedAssetIds,
        bulkReturnedQty,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ArrowDownLeft className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Check In Event Pack Return</h2>
              <p className="text-xs text-slate-400">
                {pack.event_name} ({pack.recipient_name})
                {pack.outbound_tracking ? ` · FedEx ${pack.outbound_tracking}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Return Date
                </label>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Returned Kit Condition
                </label>
                <select
                  value={conditionStatus}
                  onChange={(e) => setConditionStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                >
                  <option value="Ready For Deployment">Ready For Deployment</option>
                  <option value="Needs Restock">Needs Restock</option>
                  <option value="Needs Repair / Refurbishment">Needs Repair / Refurbishment</option>
                </select>
              </div>
            </div>

            {/* Kits & Chest Models */}
            {pack.kit_ids.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                  Kits &amp; Chest Models ({returnedKitIds.length} / {pack.kit_ids.length} returning)
                </div>
                <div className="space-y-1.5">
                  {pack.kit_ids.map((kitId) => {
                    const kit = kits.find((k) => k.kit_id === kitId);
                    const checked = returnedKitIds.includes(kitId);
                    return (
                      <button
                        key={kitId}
                        type="button"
                        onClick={() => toggleKit(kitId)}
                        className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs ${
                          checked
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-white'
                            : 'border-slate-800 bg-slate-900/60 text-slate-400'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <span className="font-mono font-bold text-sky-300">
                          {kit?.kit_code ?? kitId}
                        </span>
                        <span className="truncate">{kit?.name ?? 'Kit'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Single Assets */}
            {pack.asset_ids.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                  Single Assets ({returnedAssetIds.length} / {pack.asset_ids.length} returning)
                </div>
                <div className="space-y-1.5">
                  {pack.asset_ids.map((assetId) => {
                    const asset = assets.find((a) => a.asset_id === assetId);
                    const checked = returnedAssetIds.includes(assetId);
                    return (
                      <button
                        key={assetId}
                        type="button"
                        onClick={() => toggleAsset(assetId)}
                        className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs ${
                          checked
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-white'
                            : 'border-slate-800 bg-slate-900/60 text-slate-400'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <span className="font-mono font-bold text-sky-300">
                          {asset?.asset_number ?? assetId}
                        </span>
                        <span className="truncate">{asset?.title ?? 'Asset'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bulk Inventory Quantities */}
            {pack.bulk_lines.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="mb-1 text-xs font-bold uppercase tracking-wider text-sky-400">
                  Bulk Supplies Returned (auto-restocks Inventory)
                </div>
                <p className="mb-3 text-[11px] text-slate-400">
                  Adjust quantities down for any consumables used during the event.
                </p>
                <div className="space-y-2">
                  {pack.bulk_lines.map((line) => {
                    const qtyRet = bulkReturnedQty[line.bulk_id] ?? line.qty_out;
                    const used = line.qty_out - qtyRet;
                    return (
                      <div
                        key={line.bulk_id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-white">{line.item_name}</div>
                          <div className="text-[11px] text-slate-400">
                            Shipped: <strong className="text-slate-200">{line.qty_out}</strong>
                            {used > 0 && (
                              <span className="ml-2 text-amber-300">({used} consumed at event)</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={qtyRet <= 0}
                            onClick={() => setBulkQty(line.bulk_id, line.qty_out, qtyRet - 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-30"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={line.qty_out}
                            value={qtyRet}
                            onChange={(e) =>
                              setBulkQty(line.bulk_id, line.qty_out, Number(e.target.value) || 0)
                            }
                            className="w-12 rounded-lg border border-slate-700 bg-slate-950 py-1 text-center font-mono text-xs font-bold text-emerald-300 focus:border-sky-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={qtyRet >= line.qty_out}
                            onClick={() => setBulkQty(line.bulk_id, line.qty_out, qtyRet + 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-30"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Return Inspection Notes
              </label>
              <textarea
                rows={2}
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                placeholder="Missing items, damage notes, or restock reminders..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-800 px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-500 disabled:opacity-40"
            >
              <ArrowDownLeft className="h-4 w-4" />
              {submitting ? 'Checking In...' : 'Confirm Return & Update Quantities'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
