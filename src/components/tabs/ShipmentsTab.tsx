import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MapPin,
  PackagePlus,
  RefreshCw,
  ScanLine,
  Truck,
} from 'lucide-react';
import type {
  Asset,
  BulkInventoryItem,
  EventPackShipment,
  Kit,
  ShipmentLoan,
} from '../../types/inventory';
import { BarcodeScannerModal } from '../ui/BarcodeScannerModal';
import { EventPackBuilderModal } from '../ui/EventPackBuilderModal';
import {
  EventPackReturnModal,
  type EventPackReturnPayload,
} from '../ui/EventPackReturnModal';
import { StatusBadge } from '../ui/StatusBadge';

interface ShipmentsTabProps {
  shipments: ShipmentLoan[];
  kits: Kit[];
  assets: Asset[];
  bulkInventory: BulkInventoryItem[];
  eventPacks: EventPackShipment[];
  isAdmin: boolean;
  syncingFedEx: boolean;
  onSyncFedEx: (trackingNumbers: string[]) => void;
  onQuickCheckInKit: (kitId: string) => void;
  onQuickCheckInAsset: (assetId: string) => void;
  onCreateEventPack: (pack: EventPackShipment) => Promise<void>;
  onCheckInEventPack: (payload: EventPackReturnPayload) => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const ShipmentsTab: React.FC<ShipmentsTabProps> = ({
  shipments,
  kits,
  assets,
  bulkInventory,
  eventPacks,
  isAdmin,
  syncingFedEx,
  onSyncFedEx,
  onQuickCheckInKit,
  onQuickCheckInAsset,
  onCreateEventPack,
  onCheckInEventPack,
  onNotify,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [builderState, setBuilderState] = useState<{ open: boolean; defaultTracking: string }>({
    open: false,
    defaultTracking: '',
  });
  const [returningPack, setReturningPack] = useState<EventPackShipment | null>(null);

  const overdueLoans = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return shipments.filter(
      (s) => !s.actual_return_date && s.expected_return_date && s.expected_return_date < today
    );
  }, [shipments]);

  const allTrackingNumbers = useMemo(() => {
    const nums = new Set<string>();
    shipments.forEach((s) => {
      if (s.tracking_number) nums.add(s.tracking_number);
    });
    kits.forEach((k) => {
      if (k.last_tracking_number) nums.add(k.last_tracking_number);
    });
    eventPacks.forEach((p) => {
      if (p.outbound_tracking) nums.add(p.outbound_tracking);
      if (p.return_tracking) nums.add(p.return_tracking);
    });
    return Array.from(nums);
  }, [shipments, kits, eventPacks]);

  const handleLabelScanned = (trackingNumber: string) => {
    setShowScanner(false);
    const clean = trackingNumber.trim();
    if (!clean) return;

    // 1. Check active Event Packs (outbound or return tracking)
    const matchedPack = eventPacks.find(
      (p) =>
        p.status === 'out' &&
        (p.outbound_tracking === clean || (p.return_tracking && p.return_tracking === clean))
    );
    if (matchedPack) {
      setReturningPack(matchedPack);
      onNotify(`Matched Event Pack "${matchedPack.event_name}" for return check-in.`, 'success');
      return;
    }

    // 2. Check open individual shipments
    const matchedShipment = shipments.find(
      (s) => !s.actual_return_date && s.tracking_number === clean
    );
    if (matchedShipment) {
      if (matchedShipment.kit_id) {
        onQuickCheckInKit(matchedShipment.kit_id);
        onNotify(`Matched tracking ${clean} to ${matchedShipment.kit_id} for check-in.`, 'success');
        return;
      }
      if (matchedShipment.asset_id) {
        onQuickCheckInAsset(matchedShipment.asset_id);
        onNotify(`Matched tracking ${clean} to ${matchedShipment.asset_id} for check-in.`, 'success');
        return;
      }
    }

    // 3. Not found as an open return -> start a new Event Pack pre-filled with this FedEx label
    setBuilderState({ open: true, defaultTracking: clean });
    onNotify(`Scanned new FedEx label ${clean}. Ready to build an Event Pack.`, 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Shipments &amp; FedEx Tracking</h1>
          <p className="mt-1 text-sm text-slate-400">
            Live FedEx shipment tracking and equipment loan history (updated automatically twice daily).
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-300 hover:bg-sky-500/25 sm:flex-none"
              >
                <ScanLine className="h-4 w-4" />
                Scan FedEx Label
              </button>
              <button
                type="button"
                onClick={() => setBuilderState({ open: true, defaultTracking: '' })}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-amber-500 sm:flex-none"
              >
                <PackagePlus className="h-4 w-4" />
                Build Event Pack
              </button>
            </>
          )}
          <button
            type="button"
            disabled={syncingFedEx || allTrackingNumbers.length === 0}
            onClick={() => onSyncFedEx(allTrackingNumbers)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-sky-500 disabled:opacity-50 sm:w-auto"
          >
            <RefreshCw className={`h-4 w-4 ${syncingFedEx ? 'animate-spin' : ''}`} />
            {syncingFedEx ? 'Refreshing FedEx...' : `Refresh FedEx (${allTrackingNumbers.length})`}
          </button>
        </div>
      </div>

      {/* Multi-Item Event Packs Section */}
      {eventPacks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide text-slate-200 uppercase">
              Event Packs &amp; Multi-Item Shipments ({eventPacks.length})
            </h2>
            <span className="text-xs text-slate-400">
              Scan outbound or return FedEx label to check in the full pack
            </span>
          </div>

          <div className="space-y-3">
            {eventPacks.map((pack) => {
              const totalBulkOut = pack.bulk_lines.reduce((s, l) => s + l.qty_out, 0);
              const totalBulkReturned = pack.bulk_lines.reduce(
                (s, l) => s + (l.qty_returned ?? 0),
                0
              );

              return (
                <div
                  key={pack.pack_id}
                  className={`rounded-2xl border p-5 shadow-lg ${
                    pack.status === 'out'
                      ? 'border-amber-500/30 bg-slate-900/90'
                      : 'border-slate-800 bg-slate-900/60'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                          {pack.pack_id}
                        </span>
                        <span className="text-base font-bold text-white">{pack.event_name}</span>
                        <StatusBadge status={pack.status === 'out' ? 'Out' : 'Returned'} />
                        {pack.carrier_status && pack.status === 'out' && (
                          <StatusBadge status={pack.carrier_status} />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                        <span>
                          Recipient: <strong className="text-slate-200">{pack.recipient_name}</strong>
                        </span>
                        {pack.destination && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {pack.destination}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Shipped: {pack.ship_date}
                          {pack.expected_return_date ? ` | Expected: ${pack.expected_return_date}` : ''}
                          {pack.actual_return_date ? ` | Returned: ${pack.actual_return_date}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {pack.outbound_tracking && (
                        <a
                          href={`https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(pack.outbound_tracking)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
                          title="Outbound FedEx Tracking"
                        >
                          <Truck className="h-3.5 w-3.5" />
                          Out: {pack.outbound_tracking}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {pack.return_tracking && (
                        <a
                          href={`https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(pack.return_tracking)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                          title="Return FedEx Tracking"
                        >
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                          Ret: {pack.return_tracking}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {isAdmin && pack.status === 'out' && (
                        <button
                          type="button"
                          onClick={() => setReturningPack(pack)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                          Check In Pack
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bundled Contents Summary */}
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-800/80 pt-3 text-xs">
                    {pack.kit_ids.map((kitId) => {
                      const kit = kits.find((k) => k.kit_id === kitId);
                      return (
                        <span
                          key={kitId}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-200"
                        >
                          <strong className="font-mono text-sky-300">{kit?.kit_code ?? kitId}</strong>
                          {kit ? ` ${kit.name}` : ''}
                        </span>
                      );
                    })}
                    {pack.asset_ids.map((assetId) => {
                      const asset = assets.find((a) => a.asset_id === assetId);
                      return (
                        <span
                          key={assetId}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-200"
                        >
                          <strong className="font-mono text-amber-300">
                            {asset?.asset_number ?? assetId}
                          </strong>
                          {asset ? ` ${asset.title}` : ''}
                        </span>
                      );
                    })}
                    {pack.bulk_lines.map((line) => (
                      <span
                        key={line.bulk_id}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-200"
                      >
                        {line.item_name}:{' '}
                        <strong className="text-emerald-300">
                          {pack.status === 'returned'
                            ? `${line.qty_returned ?? 0}/${line.qty_out} returned`
                            : `${line.qty_out} sent`}
                        </strong>
                      </span>
                    ))}
                    {pack.bulk_lines.length > 0 && pack.status === 'returned' && totalBulkOut > totalBulkReturned && (
                      <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-300">
                        {totalBulkOut - totalBulkReturned} consumable(s) used at event
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Overdue Alert Banner */}
      {overdueLoans.length > 0 && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-rose-300">
            <AlertCircle className="h-4 w-4" />
            {overdueLoans.length} Overdue Loan{overdueLoans.length > 1 ? 's' : ''} Detected
          </div>
          <div className="mt-2 space-y-1 text-xs text-rose-200/90">
            {overdueLoans.map((o) => (
              <div key={o.shipment_id}>
                <strong>{o.kit_id || o.asset_id}</strong> ({o.recipient_name}) was expected back on{' '}
                {o.expected_return_date}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Shipments List */}
      <div className="space-y-3">
        {shipments.map((s) => {
          const kit = kits.find((k) => k.kit_id === s.kit_id);
          const isExpanded = expandedId === s.shipment_id;

          return (
            <div
              key={s.shipment_id}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-sky-300">
                      {s.kit_id || s.asset_id || s.shipment_id}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {kit ? kit.name : s.event_or_purpose || 'Shipment'}
                    </span>
                    <StatusBadge status={s.carrier_status || 'Logged'} />
                    {s.actual_return_date && <StatusBadge status="Returned" />}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span>
                      Recipient: <strong className="text-slate-200">{s.recipient_name || '-'}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {s.destination_city_state || '-'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Shipped: {s.ship_date || '-'} | Expected Return: {s.expected_return_date || '-'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {s.tracking_number && (
                    <>
                      <a
                        href={
                          s.tracking_url ||
                          `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(s.tracking_number)}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        {s.tracking_number}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        disabled={syncingFedEx}
                        onClick={() => onSyncFedEx([s.tracking_number])}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${syncingFedEx ? 'animate-spin' : ''}`} />
                        Refresh
                      </button>
                    </>
                  )}
                  {isAdmin && s.kit_id && !s.actual_return_date && (
                    <button
                      type="button"
                      onClick={() => onQuickCheckInKit(s.kit_id!)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Check In Return
                    </button>
                  )}
                  {isAdmin && !s.kit_id && s.asset_id && !s.actual_return_date && (
                    <button
                      type="button"
                      onClick={() => onQuickCheckInAsset(s.asset_id!)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Check In Return
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : s.shipment_id)}
                    className="rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-400 hover:text-white"
                    title="Toggle FedEx timeline"
                  >
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-4 border-t border-slate-800 pt-4 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <span className="text-slate-400">Purpose:</span>{' '}
                      <span className="text-slate-200">{s.event_or_purpose || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">FedEx ETA / Delivery:</span>{' '}
                      <span className="text-slate-200">{s.carrier_eta || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Last FedEx Update:</span>{' '}
                      <span className="text-slate-200">
                        {s.carrier_last_update
                          ? new Date(s.carrier_last_update).toLocaleString('en-US')
                          : 'Not yet synced'}
                      </span>
                    </div>
                  </div>

                  {s.carrier_events && s.carrier_events.length > 0 ? (
                    <div className="mt-4 space-y-2 border-l-2 border-sky-500/40 pl-4">
                      {s.carrier_events.slice(0, 8).map((ev, idx) => (
                        <div key={`${ev.timestamp}-${idx}`} className="text-slate-300">
                          <div className="font-semibold text-white">{ev.eventDescription}</div>
                          <div className="text-[11px] text-slate-400">
                            {ev.timestamp ? new Date(ev.timestamp).toLocaleString('en-US') : ''}
                            {ev.city ? ` - ${[ev.city, ev.stateOrProvince, ev.countryCode].filter(Boolean).join(', ')}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-400">
                      Click <strong>Refresh</strong> to pull the full FedEx scan timeline for this shipment.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {shipments.length === 0 && eventPacks.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
          No shipments logged yet. Use Build Event Pack or Check Out on any Chest Model, Kit, or Single Asset to create a shipment.
        </div>
      )}

      {showScanner && (
        <BarcodeScannerModal
          title="Scan FedEx Label (Check-In or New Pack)"
          subtitle="Scan a FedEx label to pull up an active Event Pack or shipment for check-in, or start a new Event Pack with that tracking number."
          onDetected={(tracking) => handleLabelScanned(tracking)}
          onClose={() => setShowScanner(false)}
        />
      )}

      {builderState.open && (
        <EventPackBuilderModal
          kits={kits}
          assets={assets}
          bulkInventory={bulkInventory}
          defaultTracking={builderState.defaultTracking}
          onCreatePack={onCreateEventPack}
          onClose={() => setBuilderState({ open: false, defaultTracking: '' })}
        />
      )}

      {returningPack && (
        <EventPackReturnModal
          pack={returningPack}
          kits={kits}
          assets={assets}
          onConfirmReturn={onCheckInEventPack}
          onClose={() => setReturningPack(null)}
        />
      )}
    </div>
  );
};
