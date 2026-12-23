import React, { useMemo, useState } from 'react';
import {
  Box,
  Boxes,
  CheckSquare,
  Layers,
  Minus,
  PackagePlus,
  Plus,
  ScanLine,
  Search,
  Square,
  X,
} from 'lucide-react';
import type {
  Asset,
  BulkInventoryItem,
  EventPackBulkLine,
  EventPackShipment,
  Kit,
} from '../../types/inventory';
import { BarcodeScannerModal } from './BarcodeScannerModal';

interface EventPackBuilderModalProps {
  kits: Kit[];
  assets: Asset[];
  bulkInventory: BulkInventoryItem[];
  defaultTracking?: string;
  defaultEventName?: string;
  onCreatePack: (pack: EventPackShipment) => Promise<void>;
  onClose: () => void;
}

export const EventPackBuilderModal: React.FC<EventPackBuilderModalProps> = ({
  kits,
  assets,
  bulkInventory,
  defaultTracking = '',
  defaultEventName = '',
  onCreatePack,
  onClose,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [eventName, setEventName] = useState(defaultEventName);
  const [recipientName, setRecipientName] = useState('');
  const [destination, setDestination] = useState('');
  const [shipDate, setShipDate] = useState(today);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [outboundTracking, setOutboundTracking] = useState(defaultTracking);
  const [returnTracking, setReturnTracking] = useState('');
  const [notes, setNotes] = useState('');

  const [pickerTab, setPickerTab] = useState<'kits' | 'assets' | 'bulk'>('kits');
  const [search, setSearch] = useState('');
  const [selectedKitIds, setSelectedKitIds] = useState<string[]>([]);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [bulkQtyMap, setBulkQtyMap] = useState<Record<string, number>>({});
  const [scanTarget, setScanTarget] = useState<'outbound' | 'return' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const availableKits = useMemo(
    () =>
      kits.filter((k) => {
        if (k.loan_status !== 'in') return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          k.kit_code.toLowerCase().includes(q) ||
          k.name.toLowerCase().includes(q) ||
          k.kit_type.toLowerCase().includes(q)
        );
      }),
    [kits, search]
  );

  const availableAssets = useMemo(
    () =>
      assets.filter((a) => {
        if (a.loan_status !== 'in') return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          a.asset_number.toLowerCase().includes(q) ||
          a.title.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
        );
      }),
    [assets, search]
  );

  const filteredBulk = useMemo(
    () =>
      bulkInventory.filter((b) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          b.item_code.toLowerCase().includes(q) ||
          b.item_name.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
        );
      }),
    [bulkInventory, search]
  );

  const toggleKit = (id: string) => {
    setSelectedKitIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAsset = (id: string) => {
    setSelectedAssetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const setBulkQty = (item: BulkInventoryItem, nextQty: number) => {
    const clamped = Math.max(0, Math.min(item.qty_available, nextQty));
    setBulkQtyMap((prev) => {
      const next = { ...prev };
      if (clamped === 0) {
        delete next[item.bulk_id];
      } else {
        next[item.bulk_id] = clamped;
      }
      return next;
    });
  };

  const selectedBulkLines: EventPackBulkLine[] = useMemo(() => {
    return Object.entries(bulkQtyMap)
      .filter(([, qty]) => qty > 0)
      .map(([bulkId, qty]) => {
        const item = bulkInventory.find((b) => b.bulk_id === bulkId);
        return {
          bulk_id: bulkId,
          item_code: item?.item_code ?? bulkId,
          item_name: item?.item_name ?? bulkId,
          qty_out: qty,
        };
      });
  }, [bulkQtyMap, bulkInventory]);

  const totalBulkUnits = selectedBulkLines.reduce((sum, l) => sum + l.qty_out, 0);
  const totalSelectedCount =
    selectedKitIds.length + selectedAssetIds.length + selectedBulkLines.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName.trim() || !recipientName.trim() || totalSelectedCount === 0) return;
    setSubmitting(true);
    try {
      const pack: EventPackShipment = {
        pack_id: `PACK-${Date.now().toString(36).toUpperCase()}`,
        event_name: eventName.trim(),
        recipient_name: recipientName.trim(),
        destination: destination.trim(),
        ship_date: shipDate || today,
        expected_return_date: expectedReturnDate,
        actual_return_date: null,
        carrier: 'FedEx',
        outbound_tracking: outboundTracking.trim(),
        return_tracking: returnTracking.trim(),
        status: 'out',
        kit_ids: selectedKitIds,
        asset_ids: selectedAssetIds,
        bulk_lines: selectedBulkLines,
        notes: notes.trim(),
        return_notes: '',
        created_at: new Date().toISOString(),
      };
      await onCreatePack(pack);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Build Event Kit &amp; Attach FedEx Label</h2>
              <p className="text-xs text-slate-400">
                Bundle kits, assets, and bulk supplies under one FedEx tracking number for live events like STS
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
            {/* Event & Recipient Details */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Event / Lab Name *
                </label>
                <input
                  type="text"
                  required
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="e.g., STS 2027, ISMICS, UCLA Lab"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Recipient / Rep *
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g., Ryan Brown"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Destination City / Venue
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g., Chicago, IL"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            {/* FedEx Tracking Numbers with Scan Buttons */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Outbound FedEx Tracking #
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={outboundTracking}
                    onChange={(e) => setOutboundTracking(e.target.value)}
                    placeholder="Scan or enter FedEx tracking #"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setScanTarget('outbound')}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                    title="Scan outbound FedEx label"
                  >
                    <ScanLine className="h-3.5 w-3.5" />
                    Scan
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Pre-Printed Return FedEx Tracking # (optional)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={returnTracking}
                    onChange={(e) => setReturnTracking(e.target.value)}
                    placeholder="Scan return label for fast check-in"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setScanTarget('return')}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                    title="Scan return FedEx label"
                  >
                    <ScanLine className="h-3.5 w-3.5" />
                    Scan
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Ship Date</label>
                <input
                  type="date"
                  value={shipDate}
                  onChange={(e) => setShipDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Expected Return Date
                </label>
                <input
                  type="date"
                  value={expectedReturnDate}
                  onChange={(e) => setExpectedReturnDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Pack Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Box count, weights, special handling..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Contents Picker */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPickerTab('kits')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      pickerTab === 'kits'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Kits &amp; Chests ({selectedKitIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerTab('assets')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      pickerTab === 'assets'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Box className="h-3.5 w-3.5" />
                    Single Assets ({selectedAssetIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerTab('bulk')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      pickerTab === 'bulk'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Boxes className="h-3.5 w-3.5" />
                    Bulk Stock ({selectedBulkLines.length} items / {totalBulkUnits} qty)
                  </button>
                </div>

                <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter items..."
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 py-1.5 pr-2.5 pl-8 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {pickerTab === 'kits' &&
                  (availableKits.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      No available in-stock kits match your filter.
                    </p>
                  ) : (
                    availableKits.map((k) => {
                      const selected = selectedKitIds.includes(k.kit_id);
                      return (
                        <button
                          key={k.kit_id}
                          type="button"
                          onClick={() => toggleKit(k.kit_id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                            selected
                              ? 'border-sky-500/50 bg-sky-500/15 text-white'
                              : 'border-slate-800/80 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {selected ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-sky-400" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-500" />
                            )}
                            <span className="font-mono font-bold text-sky-300">{k.kit_code}</span>
                            <span className="truncate">{k.name}</span>
                          </div>
                          <span className="shrink-0 text-[10px] text-slate-400">{k.kit_type}</span>
                        </button>
                      );
                    })
                  ))}

                {pickerTab === 'assets' &&
                  (availableAssets.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      No available in-stock single assets match your filter.
                    </p>
                  ) : (
                    availableAssets.map((a) => {
                      const selected = selectedAssetIds.includes(a.asset_id);
                      return (
                        <button
                          key={a.asset_id}
                          type="button"
                          onClick={() => toggleAsset(a.asset_id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                            selected
                              ? 'border-sky-500/50 bg-sky-500/15 text-white'
                              : 'border-slate-800/80 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {selected ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-sky-400" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-500" />
                            )}
                            <span className="font-mono font-bold text-sky-300">
                              {a.asset_number}
                            </span>
                            <span className="truncate">{a.title}</span>
                          </div>
                          <span className="shrink-0 text-[10px] text-slate-400">{a.category}</span>
                        </button>
                      );
                    })
                  ))}

                {pickerTab === 'bulk' &&
                  (filteredBulk.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      No bulk inventory items match your filter.
                    </p>
                  ) : (
                    filteredBulk.map((b) => {
                      const qty = bulkQtyMap[b.bulk_id] ?? 0;
                      return (
                        <div
                          key={b.bulk_id}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                            qty > 0
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-white'
                              : 'border-slate-800/80 bg-slate-900/60 text-slate-300'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold">{b.item_name}</div>
                            <div className="text-[10px] text-slate-400">
                              {b.category} · <span className="text-emerald-300">{b.qty_available} avail</span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={qty <= 0}
                              onClick={() => setBulkQty(b, qty - 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-30"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={b.qty_available}
                              value={qty}
                              onChange={(e) => setBulkQty(b, Number(e.target.value) || 0)}
                              className="w-12 rounded-lg border border-slate-700 bg-slate-950 py-1 text-center font-mono text-xs font-bold text-white focus:border-sky-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={qty >= b.qty_available}
                              onClick={() => setBulkQty(b, qty + 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-30"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-4">
            <div className="text-xs text-slate-400">
              Packed:{' '}
              <strong className="text-white">
                {selectedKitIds.length} kits, {selectedAssetIds.length} assets, {totalBulkUnits}{' '}
                bulk units
              </strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || totalSelectedCount === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-sky-500 disabled:opacity-40"
              >
                <PackagePlus className="h-4 w-4" />
                {submitting ? 'Checking Out...' : 'Check Out Event Pack'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {scanTarget && (
        <BarcodeScannerModal
          title={
            scanTarget === 'outbound'
              ? 'Scan Outbound FedEx Label'
              : 'Scan Return FedEx Label'
          }
          onDetected={(tracking) => {
            if (scanTarget === 'outbound') {
              setOutboundTracking(tracking);
            } else {
              setReturnTracking(tracking);
            }
            setScanTarget(null);
          }}
          onClose={() => setScanTarget(null)}
        />
      )}
    </div>
  );
};
