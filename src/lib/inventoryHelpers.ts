import type {
  Asset,
  BulkInventoryItem,
  Kit,
  ShipmentLoan,
} from '../types/inventory';

export interface RestockSummary {
  outOfStockCount: number;
  lowStockCount: number;
  totalAlertCount: number;
  totalBulkUnits: number;
}

export interface TransitionCheckOutParams {
  targetType: 'kit' | 'asset';
  targetId: string;
  recipientName: string;
  trackingNumber: string;
  nowIso: string;
}

export interface TransitionCheckInParams {
  targetType: 'kit' | 'asset';
  targetId: string;
  conditionStatus: string;
  inspectionNotes: string;
  returnDate: string;
  nowIso: string;
}

export function getRestockSummary(bulkInventory: BulkInventoryItem[]): RestockSummary {
  let outOfStockCount = 0;
  let lowStockCount = 0;
  let totalBulkUnits = 0;

  for (const item of bulkInventory) {
    totalBulkUnits += item.qty_available;
    if (item.reorder_level > 0) {
      if (item.qty_available === 0) {
        outOfStockCount += 1;
      } else if (item.qty_available <= item.reorder_level) {
        lowStockCount += 1;
      }
    }
  }

  return {
    outOfStockCount,
    lowStockCount,
    totalAlertCount: outOfStockCount + lowStockCount,
    totalBulkUnits,
  };
}

export function applyCheckOutToInventory(
  kits: Kit[],
  assets: Asset[],
  params: TransitionCheckOutParams
): { kits: Kit[]; assets: Asset[] } {
  const recipient = params.recipientName.trim();
  const trackingClean = params.trackingNumber.trim();
  const carrierStatus = trackingClean ? 'Label Created' : 'Checked Out';

  return {
    kits:
      params.targetType === 'kit'
        ? kits.map((k) =>
            k.kit_id === params.targetId
              ? {
                  ...k,
                  loan_status: 'out',
                  current_loanee: recipient,
                  last_tracking_number: trackingClean || k.last_tracking_number,
                  last_carrier_status: carrierStatus,
                  updated_at: params.nowIso,
                }
              : k
          )
        : kits,
    assets:
      params.targetType === 'asset'
        ? assets.map((a) =>
            a.asset_id === params.targetId
              ? {
                  ...a,
                  loan_status: 'out',
                  loanee: recipient,
                  updated_at: params.nowIso,
                }
              : a
          )
        : assets,
  };
}

export function applyCheckInToInventory(
  kits: Kit[],
  assets: Asset[],
  shipments: ShipmentLoan[],
  params: TransitionCheckInParams
): { kits: Kit[]; assets: Asset[]; shipments: ShipmentLoan[] } {
  const condition = params.conditionStatus || 'Ready For Deployment';
  const notes = params.inspectionNotes.trim();

  return {
    kits:
      params.targetType === 'kit'
        ? kits.map((k) =>
            k.kit_id === params.targetId
              ? {
                  ...k,
                  loan_status: 'in',
                  current_loanee: 'CoreSync',
                  condition_status: condition,
                  updated_at: params.nowIso,
                }
              : k
          )
        : kits,
    assets:
      params.targetType === 'asset'
        ? assets.map((a) =>
            a.asset_id === params.targetId
              ? {
                  ...a,
                  loan_status: 'in',
                  loanee: '',
                  asset_status_label: condition,
                  updated_at: params.nowIso,
                }
              : a
          )
        : assets,
    shipments: shipments.map((s) => {
      const matches =
        (params.targetType === 'kit' && s.kit_id === params.targetId) ||
        (params.targetType === 'asset' && s.asset_id === params.targetId);
      if (matches && !s.actual_return_date) {
        return {
          ...s,
          actual_return_date: params.returnDate,
          carrier_status: 'Returned',
          inspection_notes: notes || s.inspection_notes,
        };
      }
      return s;
    }),
  };
}
