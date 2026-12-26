import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { Asset, BulkInventoryItem, Kit, LoanStatus } from '../../types/inventory';

type EditTarget =
  | { kind: 'kit'; item: Kit | null; defaultType?: string }
  | { kind: 'asset'; item: Asset | null }
  | { kind: 'bulk'; item: BulkInventoryItem | null };

interface ItemEditModalProps {
  target: EditTarget;
  orgId: string;
  onClose: () => void;
  onSaveKit: (kit: Kit) => Promise<void>;
  onSaveAsset: (asset: Asset) => Promise<void>;
  onSaveBulk: (item: BulkInventoryItem) => Promise<void>;
}

export const ItemEditModal: React.FC<ItemEditModalProps> = ({
  target,
  orgId,
  onClose,
  onSaveKit,
  onSaveAsset,
  onSaveBulk,
}) => {
  const [saving, setSaving] = useState(false);

  // Kit state
  const [kitId, setKitId] = useState(target.kind === 'kit' ? target.item?.kit_id ?? '' : '');
  const [kitCode, setKitCode] = useState(target.kind === 'kit' ? target.item?.kit_code ?? '' : '');
  const [kitName, setKitName] = useState(target.kind === 'kit' ? target.item?.name ?? '' : '');
  const [kitType, setKitType] = useState(
    target.kind === 'kit' ? target.item?.kit_type ?? target.defaultType ?? 'Silicone Chest Model' : ''
  );
  const [kitStatus, setKitStatus] = useState<LoanStatus>(
    target.kind === 'kit' ? target.item?.loan_status ?? 'in' : 'in'
  );
  const [kitLoanee, setKitLoanee] = useState(target.kind === 'kit' ? target.item?.current_loanee ?? 'CoreSync' : 'CoreSync');
  const [kitCondition, setKitCondition] = useState(
    target.kind === 'kit' ? target.item?.condition_status ?? 'Ready For Deployment' : 'Ready For Deployment'
  );
  const [kitLocation, setKitLocation] = useState(
    target.kind === 'kit' ? target.item?.storage_location ?? 'CoreSync Hub, Bay A-01' : 'CoreSync Hub, Bay A-01'
  );
  const [kitTracking, setKitTracking] = useState(
    target.kind === 'kit' ? target.item?.last_tracking_number ?? '' : ''
  );
  const [kitNotes, setKitNotes] = useState(target.kind === 'kit' ? target.item?.notes ?? '' : '');

  // Asset state
  const [assetId, setAssetId] = useState(target.kind === 'asset' ? target.item?.asset_id ?? '' : '');
  const [assetTitle, setAssetTitle] = useState(target.kind === 'asset' ? target.item?.title ?? '' : '');
  const [assetCat, setAssetCat] = useState(target.kind === 'asset' ? target.item?.category ?? 'Event Gear' : '');
  const [assetStatus, setAssetStatus] = useState<LoanStatus>(
    target.kind === 'asset' ? target.item?.loan_status ?? 'in' : 'in'
  );
  const [assetLoanee, setAssetLoanee] = useState(target.kind === 'asset' ? target.item?.loanee ?? '' : '');
  const [assetCond, setAssetCond] = useState(
    target.kind === 'asset' ? target.item?.asset_status_label ?? 'Ready For Deployment' : ''
  );
  const [assetHs, setAssetHs] = useState(target.kind === 'asset' ? target.item?.hs_code ?? '' : '');
  const [assetValue, setAssetValue] = useState(
    target.kind === 'asset' ? String(target.item?.declared_value_usd ?? 0) : '0'
  );
  const [assetLocation, setAssetLocation] = useState(
    target.kind === 'asset' ? target.item?.storage_location ?? 'CoreSync Hub, Bay A-01' : 'CoreSync Hub, Bay A-01'
  );
  const [assetNotes, setAssetNotes] = useState(target.kind === 'asset' ? target.item?.notes ?? '' : '');

  // Bulk state
  const [bulkId, setBulkId] = useState(target.kind === 'bulk' ? target.item?.bulk_id ?? '' : '');
  const [bulkName, setBulkName] = useState(target.kind === 'bulk' ? target.item?.item_name ?? '' : '');
  const [bulkCat, setBulkCat] = useState(target.kind === 'bulk' ? target.item?.category ?? 'General' : '');
  const [bulkAvail, setBulkAvail] = useState(
    target.kind === 'bulk' ? String(target.item?.qty_available ?? 0) : '0'
  );
  const [bulkTotal, setBulkTotal] = useState(
    target.kind === 'bulk' ? String(target.item?.qty_total ?? 0) : '0'
  );
  const [bulkReorder, setBulkReorder] = useState(
    target.kind === 'bulk' ? String(target.item?.reorder_level ?? 2) : '2'
  );
  const [bulkLoc, setBulkLoc] = useState(
    target.kind === 'bulk' ? target.item?.storage_location ?? 'CoreSync Hub, Bay A-01' : 'CoreSync Hub, Bay A-01'
  );
  const [bulkNotes, setBulkNotes] = useState(target.kind === 'bulk' ? target.item?.notes ?? '' : '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const nowIso = new Date().toISOString();
    try {
      if (target.kind === 'kit') {
        const id = kitId.trim() || `KIT-${Date.now().toString(36).toUpperCase()}`;
        await onSaveKit({
          kit_id: id,
          org_id: target.item?.org_id ?? orgId,
          kit_code: kitCode.trim() || id,
          name: kitName.trim(),
          kit_type: kitType.trim(),
          loan_status: kitStatus,
          current_loanee: kitLoanee.trim() || 'CoreSync',
          condition_status: kitCondition.trim(),
          weight_lbs: target.item?.weight_lbs ?? null,
          dimensions_in: target.item?.dimensions_in ?? '',
          storage_location: kitLocation.trim(),
          last_tracking_number: kitTracking.trim(),
          last_carrier_status: target.item?.last_carrier_status ?? '',
          notes: kitNotes.trim(),
          updated_at: nowIso,
        });
      } else if (target.kind === 'asset') {
        const id = assetId.trim() || `AST-${Date.now().toString(36).toUpperCase()}`;
        await onSaveAsset({
          asset_id: id,
          org_id: target.item?.org_id ?? orgId,
          kit_id: target.item?.kit_id ?? null,
          asset_number: id,
          title: assetTitle.trim(),
          category: assetCat.trim(),
          loan_status: assetStatus,
          loanee: assetLoanee.trim(),
          asset_status_label: assetCond.trim(),
          origin_type: target.item?.origin_type ?? 'Purchased Accessory',
          hs_code: assetHs.trim(),
          customs_description: target.item?.customs_description ?? '',
          declared_value_usd: Number(assetValue) || 0,
          storage_location: assetLocation.trim(),
          notes: assetNotes.trim(),
          updated_at: nowIso,
        });
      } else {
        const id = bulkId.trim() || `BLK-${Date.now().toString(36).toUpperCase()}`;
        await onSaveBulk({
          bulk_id: id,
          org_id: target.item?.org_id ?? orgId,
          item_code: id,
          item_name: bulkName.trim(),
          category: bulkCat.trim(),
          qty_available: Math.max(0, Number.parseInt(bulkAvail, 10) || 0),
          qty_total: Math.max(0, Number.parseInt(bulkTotal, 10) || 0),
          reorder_level: Math.max(0, Number.parseInt(bulkReorder, 10) || 0),
          storage_location: bulkLoc.trim(),
          notes: bulkNotes.trim(),
          updated_at: nowIso,
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const title =
    target.kind === 'kit'
      ? target.item
        ? `Edit ${target.item.kit_code}`
        : 'Add New Kit / Chest Model'
      : target.kind === 'asset'
      ? target.item
        ? `Edit Asset ${target.item.asset_number}`
        : 'Add Single Asset'
      : target.item
      ? `Edit ${target.item.item_code}`
      : 'Add Bulk Inventory SKU';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="text-base font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {target.kind === 'kit' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Kit ID *</label>
                  <input
                    required
                    disabled={Boolean(target.item)}
                    value={kitId}
                    onChange={(e) => setKitId(e.target.value)}
                    placeholder="e.g., D7 or WHAART-3"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Kit Code *</label>
                  <input
                    required
                    value={kitCode}
                    onChange={(e) => setKitCode(e.target.value)}
                    placeholder="e.g., DLM-7"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Name *</label>
                  <input
                    required
                    value={kitName}
                    onChange={(e) => setKitName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Kit Type *</label>
                  <select
                    value={kitType}
                    onChange={(e) => setKitType(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="Silicone Chest Model">Silicone Chest Model</option>
                    <option value="Wet Lab Kit">Wet Lab Kit</option>
                    <option value="Instrument Kit">Instrument Kit</option>
                    <option value="Pelican Case">Pelican Case</option>
                    <option value="Trade Show Display">Trade Show Display</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Loan Status</label>
                  <select
                    value={kitStatus}
                    onChange={(e) => setKitStatus(e.target.value as LoanStatus)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="in">In Stock</option>
                    <option value="out">Checked Out</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Current Loanee</label>
                  <input
                    value={kitLoanee}
                    onChange={(e) => setKitLoanee(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Condition</label>
                  <input
                    value={kitCondition}
                    onChange={(e) => setKitCondition(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Storage Location</label>
                  <input
                    value={kitLocation}
                    onChange={(e) => setKitLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Last FedEx Tracking #</label>
                  <input
                    value={kitTracking}
                    onChange={(e) => setKitTracking(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Notes</label>
                <textarea
                  rows={2}
                  value={kitNotes}
                  onChange={(e) => setKitNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </>
          )}

          {target.kind === 'asset' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Asset # / ID *</label>
                  <input
                    required
                    disabled={Boolean(target.item)}
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                    placeholder="e.g., TC-8FT-6"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Category *</label>
                  <input
                    required
                    value={assetCat}
                    onChange={(e) => setAssetCat(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Title *</label>
                <input
                  required
                  value={assetTitle}
                  onChange={(e) => setAssetTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Status</label>
                  <select
                    value={assetStatus}
                    onChange={(e) => setAssetStatus(e.target.value as LoanStatus)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="in">In Stock</option>
                    <option value="out">Checked Out</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Loanee</label>
                  <input
                    value={assetLoanee}
                    onChange={(e) => setAssetLoanee(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Condition Label</label>
                  <input
                    value={assetCond}
                    onChange={(e) => setAssetCond(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">HS Code (Customs)</label>
                  <input
                    value={assetHs}
                    onChange={(e) => setAssetHs(e.target.value)}
                    placeholder="e.g., 9023.00"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Declared Value (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={assetValue}
                    onChange={(e) => setAssetValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Location</label>
                  <input
                    value={assetLocation}
                    onChange={(e) => setAssetLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Notes</label>
                <textarea
                  rows={2}
                  value={assetNotes}
                  onChange={(e) => setAssetNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </>
          )}

          {target.kind === 'bulk' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Item Code *</label>
                  <input
                    required
                    disabled={Boolean(target.item)}
                    value={bulkId}
                    onChange={(e) => setBulkId(e.target.value)}
                    placeholder="e.g., BLK-238"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Category *</label>
                  <input
                    required
                    value={bulkCat}
                    onChange={(e) => setBulkCat(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Item Name *</label>
                <input
                  required
                  value={bulkName}
                  onChange={(e) => setBulkName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Qty Available</label>
                  <input
                    type="number"
                    min="0"
                    value={bulkAvail}
                    onChange={(e) => setBulkAvail(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Qty Total</label>
                  <input
                    type="number"
                    min="0"
                    value={bulkTotal}
                    onChange={(e) => setBulkTotal(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">Reorder Level</label>
                  <input
                    type="number"
                    min="0"
                    value={bulkReorder}
                    onChange={(e) => setBulkReorder(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Storage Location</label>
                <input
                  value={bulkLoc}
                  onChange={(e) => setBulkLoc(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Notes</label>
                <textarea
                  rows={2}
                  value={bulkNotes}
                  onChange={(e) => setBulkNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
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
              disabled={saving}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
