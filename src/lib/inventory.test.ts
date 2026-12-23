import { describe, expect, it } from 'vitest';
import {
  SEED_ASSETS,
  SEED_BULK_INVENTORY,
  SEED_KITS,
  SEED_ORGANIZATIONS,
  SEED_SHIPMENTS,
} from '../data/initialSeedData';
import {
  applyCheckInToInventory,
  applyCheckOutToInventory,
  getRestockSummary,
} from './inventoryHelpers';
import {
  buildReportMetrics,
  escapeHtml,
  formatDateLabel,
  isChestModel,
} from './reportExport';
import type { BulkInventoryItem, Kit } from '../types/inventory';

describe('CoreSync Logistics Inventory Portal', () => {
  describe('Check-In / Check-Out Status Transitions', () => {
    it('transitions a kit from in -> out with loanee and carrier status on check-out', () => {
      const targetKit = SEED_KITS.find((k) => k.loan_status === 'in') ?? SEED_KITS[0];
      const nowIso = '2026-12-22T15:00:00.000Z';

      const result = applyCheckOutToInventory(SEED_KITS, SEED_ASSETS, {
        targetType: 'kit',
        targetId: targetKit.kit_id,
        recipientName: 'Dr. Jordan Patel',
        trackingNumber: '794612345678',
        nowIso,
      });

      const updated = result.kits.find((k) => k.kit_id === targetKit.kit_id);
      expect(updated?.loan_status).toBe('out');
      expect(updated?.current_loanee).toBe('Dr. Jordan Patel');
      expect(updated?.last_tracking_number).toBe('794612345678');
      expect(updated?.last_carrier_status).toBe('Label Created');
      expect(updated?.updated_at).toBe(nowIso);
    });

    it('transitions an asset from in -> out -> in and closes open shipment records on check-in', () => {
      const targetAsset = SEED_ASSETS[0];
      const outIso = '2026-12-22T15:00:00.000Z';
      const inIso = '2026-12-23T10:30:00.000Z';

      const checkedOut = applyCheckOutToInventory(SEED_KITS, SEED_ASSETS, {
        targetType: 'asset',
        targetId: targetAsset.asset_id,
        recipientName: 'Clinical Lab East',
        trackingNumber: '',
        nowIso: outIso,
      });

      const outAsset = checkedOut.assets.find((a) => a.asset_id === targetAsset.asset_id);
      expect(outAsset?.loan_status).toBe('out');
      expect(outAsset?.loanee).toBe('Clinical Lab East');

      const openShipment = {
        ...SEED_SHIPMENTS[0],
        shipment_id: 'SHP-TEST-01',
        kit_id: null,
        asset_id: targetAsset.asset_id,
        actual_return_date: null,
        carrier_status: 'In Transit',
        inspection_notes: '',
      };

      const checkedIn = applyCheckInToInventory(
        checkedOut.kits,
        checkedOut.assets,
        [openShipment],
        {
          targetType: 'asset',
          targetId: targetAsset.asset_id,
          conditionStatus: 'Ready For Deployment',
          inspectionNotes: 'Inspected and sanitized.',
          returnDate: '2026-12-23',
          nowIso: inIso,
        }
      );

      const inAsset = checkedIn.assets.find((a) => a.asset_id === targetAsset.asset_id);
      expect(inAsset?.loan_status).toBe('in');
      expect(inAsset?.loanee).toBe('');
      expect(inAsset?.asset_status_label).toBe('Ready For Deployment');
      expect(checkedIn.shipments[0].actual_return_date).toBe('2026-12-23');
      expect(checkedIn.shipments[0].carrier_status).toBe('Returned');
      expect(checkedIn.shipments[0].inspection_notes).toBe('Inspected and sanitized.');
    });
  });

  describe('Restock Alert Counts', () => {
    it('counts out-of-stock, low-stock, total alerts, and total bulk units accurately', () => {
      const sampleBulk: BulkInventoryItem[] = [
        { ...SEED_BULK_INVENTORY[0], bulk_id: 'b1', qty_available: 0, reorder_level: 10 },
        { ...SEED_BULK_INVENTORY[0], bulk_id: 'b2', qty_available: 5, reorder_level: 5 },
        { ...SEED_BULK_INVENTORY[0], bulk_id: 'b3', qty_available: 3, reorder_level: 8 },
        { ...SEED_BULK_INVENTORY[0], bulk_id: 'b4', qty_available: 25, reorder_level: 10 },
        { ...SEED_BULK_INVENTORY[0], bulk_id: 'b5', qty_available: 0, reorder_level: 0 },
      ];

      const summary = getRestockSummary(sampleBulk);
      expect(summary.outOfStockCount).toBe(1);
      expect(summary.lowStockCount).toBe(2);
      expect(summary.totalAlertCount).toBe(3);
      expect(summary.totalBulkUnits).toBe(33);
    });
  });

  describe('Report Payload Helpers', () => {
    it('classifies chest models case-insensitively', () => {
      const chestKit: Kit = { ...SEED_KITS[0], kit_type: 'Silicone Chest Model' };
      const wetLabKit: Kit = { ...SEED_KITS[0], kit_type: 'Wet Lab Kit' };

      expect(isChestModel(chestKit)).toBe(true);
      expect(isChestModel(wetLabKit)).toBe(false);
    });

    it('escapes HTML entities and formats date labels safely', () => {
      expect(escapeHtml('<script>"A & B"</script>')).toBe(
        '&lt;script&gt;&quot;A &amp; B&quot;&lt;/script&gt;'
      );
      expect(formatDateLabel(null)).toBe('-');
      expect(formatDateLabel('not-a-date')).toBe('not-a-date');
      expect(formatDateLabel('2026-12-22T12:00:00Z')).toContain('2026');
    });

    it('aggregates report summary metrics across kits, assets, bulk SKUs, and shipments', () => {
      const metrics = buildReportMetrics({
        organization: SEED_ORGANIZATIONS[0],
        kits: SEED_KITS,
        assets: SEED_ASSETS,
        bulkInventory: SEED_BULK_INVENTORY,
        shipments: SEED_SHIPMENTS,
        generatedBy: 'Demo Admin',
      });

      expect(metrics.chestModelsTotal + metrics.standardKitsTotal).toBe(SEED_KITS.length);
      expect(metrics.assetsTotal).toBe(SEED_ASSETS.length);
      expect(metrics.activeShipments + metrics.returnedShipments).toBe(SEED_SHIPMENTS.length);
      expect(metrics.totalBulkUnits).toBeGreaterThan(0);
    });
  });
});
