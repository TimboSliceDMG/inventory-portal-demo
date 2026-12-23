import React, { useState } from 'react';
import { FileSpreadsheet, Printer, X } from 'lucide-react';
import {
  downloadExcelInventoryReport,
  isChestModel,
  openPrintableInventoryReport,
  type InventoryReportPayload,
} from '../../lib/reportExport';

interface ReportModalProps {
  payload: InventoryReportPayload;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ payload, onClose }) => {
  const [exportingExcel, setExportingExcel] = useState(false);
  const { organization, kits, assets, bulkInventory, shipments } = payload;
  const chestModels = kits.filter(isChestModel);
  const standardKits = kits.filter((k) => !isChestModel(k));
  const restockAlerts = bulkInventory.filter(
    (b) => b.reorder_level > 0 && b.qty_available <= b.reorder_level
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-white">Full Inventory Report Export</h2>
            <p className="text-xs text-slate-400">
              Formatted executive report for {organization.name} ({organization.org_id})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Live Report Contents Preview */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-sky-400">
              Included Report Sections
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/70 px-3 py-2">
                <div className="text-slate-400">Chest Models</div>
                <div className="mt-0.5 text-sm font-bold text-white">
                  {chestModels.length} units ({chestModels.filter((k) => k.loan_status === 'in').length} In)
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/70 px-3 py-2">
                <div className="text-slate-400">Kits</div>
                <div className="mt-0.5 text-sm font-bold text-white">
                  {standardKits.length} kits ({standardKits.filter((k) => k.loan_status === 'in').length} In)
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/70 px-3 py-2">
                <div className="text-slate-400">Bulk Inventory</div>
                <div className="mt-0.5 text-sm font-bold text-white">
                  {bulkInventory.length} SKUs ({restockAlerts.length} alerts)
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/70 px-3 py-2">
                <div className="text-slate-400">Single Assets &amp; Shipments</div>
                <div className="mt-0.5 text-sm font-bold text-white">
                  {assets.length} assets / {shipments.length} loans
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={exportingExcel}
              onClick={async () => {
                setExportingExcel(true);
                try {
                  await downloadExcelInventoryReport(payload);
                  onClose();
                } finally {
                  setExportingExcel(false);
                }
              }}
              className="flex flex-col items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center transition hover:bg-emerald-500/20 disabled:opacity-60"
            >
              <FileSpreadsheet className="h-7 w-7 text-emerald-400" />
              <div className="text-sm font-bold text-white">
                {exportingExcel ? 'Preparing Excel...' : 'Download Excel (.xlsx)'}
              </div>
              <div className="text-[11px] text-slate-400">
                6 auto-sized tabs: Summary, Chest Models, Kits, Bulk, Assets, Shipments
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                openPrintableInventoryReport(payload);
                onClose();
              }}
              className="flex flex-col items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-center transition hover:bg-sky-500/20"
            >
              <Printer className="h-7 w-7 text-sky-400" />
              <div className="text-sm font-bold text-white">Printable / PDF Report</div>
              <div className="text-[11px] text-slate-400">
                Cleanly formatted CoreSync + {organization.name} report ready to print or Save as PDF
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
