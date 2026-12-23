import React, { useState } from 'react';
import { CalendarDays, Plus, Save, Trash2, X } from 'lucide-react';
import type { ClinicalLabEvent, EventChecklistItem, LabEventStatus } from '../../types/inventory';

interface LabEventModalProps {
  event: ClinicalLabEvent | null;
  onSave: (event: ClinicalLabEvent) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const STATUS_OPTIONS: Array<{ value: LabEventStatus; label: string }> = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'in_preparation', label: 'In Preparation' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const LabEventModal: React.FC<LabEventModalProps> = ({
  event: existing,
  onSave,
  onDelete,
  onClose,
}) => {
  const isNew = !existing;
  const [account, setAccount] = useState(existing?.account ?? '');
  const [date, setDate] = useState(existing?.date ?? new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(existing?.time ?? '');
  const [salesRep, setSalesRep] = useState(existing?.salesRep ?? '');
  const [surgeonTargets, setSurgeonTargets] = useState(existing?.surgeonTargets ?? '');
  const [location, setLocation] = useState(existing?.location ?? '');
  const [status, setStatus] = useState<LabEventStatus>(existing?.status ?? 'scheduled');
  const [clinicalSupport, setClinicalSupport] = useState(existing?.clinicalSupport ?? '');
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState(existing?.googleSheetsUrl ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [equipment, setEquipment] = useState<EventChecklistItem[]>(existing?.equipment ?? []);

  const [newItemCategory, setNewItemCategory] = useState('Instruments');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');

  const handleAddItem = () => {
    if (!newItemLabel.trim()) return;
    setEquipment((prev) => [
      ...prev,
      {
        id: `ev-item-${Date.now()}-${prev.length}`,
        category: newItemCategory,
        label: newItemLabel.trim(),
        qty: newItemQty.trim() || '1',
      },
    ]);
    setNewItemLabel('');
    setNewItemQty('1');
  };

  const handleRemoveItem = (id: string) => {
    setEquipment((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!account.trim() || !date) return;

    const nextEvent: ClinicalLabEvent = {
      id: existing?.id ?? `evt-${Date.now()}`,
      account: account.trim(),
      salesRep: salesRep.trim() || 'NovaMed Rep',
      surgeonTargets: surgeonTargets.trim() || 'Clinical Attendees',
      location: location.trim() || account.trim(),
      date,
      time: time.trim() || 'TBD',
      status,
      clinicalSupport: clinicalSupport.trim() || 'Standard Support',
      notes: notes.trim(),
      sourceFile: existing?.sourceFile,
      downloadUrl: existing?.downloadUrl,
      googleSheetsUrl: googleSheetsUrl.trim() || undefined,
      equipment,
    };

    onSave(nextEvent);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {isNew ? 'Add Clinical Lab Event' : 'Update Clinical Lab Event'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Track workshop dates, reps, targets, and required packing checklist items
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Hospital / Account *
              </label>
              <input
                type="text"
                required
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                placeholder="e.g., Cleveland Clinic"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LabEventStatus)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Sales Rep</label>
              <input
                type="text"
                value={salesRep}
                onChange={(e) => setSalesRep(e.target.value)}
                placeholder="e.g., David Drachman"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Start Time &amp; Duration
              </label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g., 9:30 AM (90 mins)"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Clinical Support
              </label>
              <input
                type="text"
                value={clinicalSupport}
                onChange={(e) => setClinicalSupport(e.target.value)}
                placeholder="e.g., Sean Rollo"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Key Surgeon Targets
              </label>
              <input
                type="text"
                value={surgeonTargets}
                onChange={(e) => setSurgeonTargets(e.target.value)}
                placeholder="e.g., CCF Residents, Dr. Smith"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Lab Location / Room
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., 3rd Floor Conference Room"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Demo Dataset Request Form URL (optional)
              </label>
              <input
                type="url"
                value={googleSheetsUrl}
                onChange={(e) => setGoogleSheetsUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Shipping notes, special requests..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Checklist Equipment Builder */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="mb-2 text-xs font-bold text-slate-200">
              Event Checklist Items ({equipment.length})
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={newItemCategory}
                onChange={(e) => setNewItemCategory(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
              >
                <option value="Instruments">Instruments</option>
                <option value="Suture">Suture</option>
                <option value="Perceval">Perceval</option>
                <option value="Memo">Memo</option>
                <option value="Haart">Haart</option>
                <option value="Other">Other</option>
              </select>
              <input
                type="text"
                value={newItemLabel}
                onChange={(e) => setNewItemLabel(e.target.value)}
                placeholder="Item description (e.g., MICS Dry Lab Model)"
                className="min-w-[180px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
              <input
                type="text"
                value={newItemQty}
                onChange={(e) => setNewItemQty(e.target.value)}
                placeholder="Qty"
                className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {equipment.length > 0 && (
              <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {equipment.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-sky-300">
                        {item.category}
                      </span>
                      <span className="font-mono font-bold text-emerald-300">{item.qty}x</span>
                      <span className="truncate text-slate-200">{item.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-slate-500 hover:text-rose-400"
                      aria-label="Remove item"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-4">
            {!isNew && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(existing.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Event
              </button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-sky-500"
              >
                <Save className="h-3.5 w-3.5" />
                {isNew ? 'Add Event' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
