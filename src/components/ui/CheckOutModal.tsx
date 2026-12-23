import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ScanLine, X } from 'lucide-react';
import type { CheckInInput, CheckOutInput } from '../../hooks/useInventoryStore';
import { BarcodeScannerModal } from './BarcodeScannerModal';

interface CheckOutModalProps {
  mode: 'check_out' | 'check_in';
  targetType: 'kit' | 'asset';
  targetId: string;
  targetName: string;
  currentLoanee?: string;
  onClose: () => void;
  onCheckOut: (input: CheckOutInput) => Promise<void>;
  onCheckIn: (input: CheckInInput) => Promise<void>;
}

export const CheckOutModal: React.FC<CheckOutModalProps> = ({
  mode,
  targetType,
  targetId,
  targetName,
  currentLoanee,
  onClose,
  onCheckOut,
  onCheckIn,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [recipientName, setRecipientName] = useState('');
  const [eventOrPurpose, setEventOrPurpose] = useState('');
  const [destinationCityState, setDestinationCityState] = useState('');
  const [shipDate, setShipDate] = useState(today);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [carrier, setCarrier] = useState('FedEx');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');

  // Check-in fields
  const [conditionStatus, setConditionStatus] = useState('Ready For Deployment');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [returnDate, setReturnDate] = useState(today);
  const [submitting, setSubmitting] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'check_out') {
        await onCheckOut({
          targetType,
          targetId,
          eventOrPurpose,
          recipientName,
          destinationCityState,
          shipDate,
          expectedReturnDate,
          carrier,
          trackingNumber,
          notes,
        });
      } else {
        await onCheckIn({
          targetType,
          targetId,
          conditionStatus,
          inspectionNotes,
          returnDate,
        });
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                mode === 'check_out'
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {mode === 'check_out' ? (
                <ArrowUpRight className="h-5 w-5" />
              ) : (
                <ArrowDownLeft className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {mode === 'check_out' ? 'Check Out Asset / Kit' : 'Check In Return'}
              </h2>
              <p className="text-xs text-slate-400">
                {targetId} - {targetName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {mode === 'check_out' ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Recipient / Loanee *
                  </label>
                  <input
                    required
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g., Archetype Biomedical or Dr. Smith"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Event / Purpose *
                  </label>
                  <input
                    required
                    type="text"
                    value={eventOrPurpose}
                    onChange={(e) => setEventOrPurpose(e.target.value)}
                    placeholder="e.g., STS Workshop, Refurbishment"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Destination City / Country
                  </label>
                  <input
                    type="text"
                    value={destinationCityState}
                    onChange={(e) => setDestinationCityState(e.target.value)}
                    placeholder="e.g., Boston, MA"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Ship Date
                  </label>
                  <input
                    type="date"
                    value={shipDate}
                    onChange={(e) => setShipDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Expected Return
                  </label>
                  <input
                    type="date"
                    value={expectedReturnDate}
                    onChange={(e) => setExpectedReturnDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Carrier
                  </label>
                  <select
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  >
                    <option value="FedEx">FedEx</option>
                    <option value="UPS">UPS</option>
                    <option value="USPS">USPS</option>
                    <option value="Hand Delivery">Hand Delivery</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    FedEx Tracking Number
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="e.g., 794600128902"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowScanner(true)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                      title="Scan FedEx barcode label"
                    >
                      <ScanLine className="h-4 w-4" />
                      Scan
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Packing / Shipment Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Checklist verified, return label included..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </>
          ) : (
            <>
              {currentLoanee && (
                <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-xs text-slate-300">
                  Returning from: <strong className="text-white">{currentLoanee}</strong>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Return Date
                  </label>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Post-Return Condition
                  </label>
                  <select
                    value={conditionStatus}
                    onChange={(e) => setConditionStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  >
                    <option value="Ready For Deployment">Ready For Deployment</option>
                    <option value="Needs Restock">Needs Restock</option>
                    <option value="Dry Cleaning / Check">Dry Cleaning / Check</option>
                    <option value="Needs Refurbishment">Needs Refurbishment</option>
                    <option value="Quarantine / Damaged">Quarantine / Damaged</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Return Inspection Notes
                </label>
                <textarea
                  rows={3}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="All instruments accounted for, silicone skin inspected, restocked disposables..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2.5 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-50 ${
                mode === 'check_out'
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {submitting
                ? 'Saving...'
                : mode === 'check_out'
                ? 'Confirm Check-Out'
                : 'Confirm Check-In'}
            </button>
          </div>
        </form>
      </div>

      {showScanner && (
        <BarcodeScannerModal
          title="Scan FedEx Shipping Label"
          subtitle="Scan the barcode on your FedEx label using your phone camera or a USB/Bluetooth scanner."
          onDetected={(tracking) => {
            setTrackingNumber(tracking);
            setCarrier('FedEx');
            setShowScanner(false);
          }}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
};
