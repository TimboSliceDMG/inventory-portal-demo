import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckSquare,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Square,
} from 'lucide-react';
import { OPERATIONAL_CHECKLISTS, PORTAL_DOCUMENTS } from '../../data/checklists';
import type { Organization, PortalDocument } from '../../types/inventory';
import { FormDocumentModal } from '../ui/FormDocumentModal';

interface ChecklistsFormsTabProps {
  organization: Organization;
  isAdmin: boolean;
  onNotify?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const CHECKLIST_STORAGE_KEY = 'coresync_demo_v2_checklists';
const FORMS_STORAGE_KEY = 'coresync_demo_v2_portal_documents_v5';

function loadSavedDocuments(): PortalDocument[] {
  try {
    const raw = localStorage.getItem(FORMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortalDocument[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to defaults
  }
  return PORTAL_DOCUMENTS;
}

export const ChecklistsFormsTab: React.FC<ChecklistsFormsTabProps> = ({
  organization,
  isAdmin,
  onNotify,
}) => {
  const [selectedId, setSelectedId] = useState(OPERATIONAL_CHECKLISTS[0].id);
  const [documents, setDocuments] = useState<PortalDocument[]>(loadSavedDocuments);
  const [editingDoc, setEditingDoc] = useState<{ open: boolean; doc: PortalDocument | null }>({
    open: false,
    doc: null,
  });

  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage error
    }
  }, [checkedMap]);

  useEffect(() => {
    try {
      localStorage.setItem(FORMS_STORAGE_KEY, JSON.stringify(documents));
    } catch {
      // Ignore storage error
    }
  }, [documents]);

  const activeChecklist =
    OPERATIONAL_CHECKLISTS.find((c) => c.id === selectedId) ?? OPERATIONAL_CHECKLISTS[0];

  const allItems = activeChecklist.sections.flatMap((s) => s.items);
  const doneCount = allItems.filter((item) => checkedMap[item.id]).length;
  const pct = allItems.length > 0 ? Math.round((doneCount / allItems.length) * 100) : 0;

  const toggleItem = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetActiveChecklist = () => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      allItems.forEach((item) => {
        delete next[item.id];
      });
      return next;
    });
  };

  const handleSaveDocument = (doc: PortalDocument) => {
    setDocuments((prev) => {
      const exists = prev.some((d) => d.id === doc.id);
      if (exists) {
        return prev.map((d) => (d.id === doc.id ? doc : d));
      }
      return [doc, ...prev];
    });
    setEditingDoc({ open: false, doc: null });
    onNotify?.(`Saved "${doc.title}"`, 'success');
  };

  const handleDeleteDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setEditingDoc({ open: false, doc: null });
    onNotify?.('Form removed from portal', 'info');
  };

  const handleResetDocuments = () => {
    setDocuments(PORTAL_DOCUMENTS);
    try {
      localStorage.removeItem(FORMS_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    onNotify?.('Restored default portal forms', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Checklists, Forms &amp; Customs
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Packing and restock checklists, downloadable lab request forms, and customs contact details.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setEditingDoc({ open: true, doc: null })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />
            Add Form / Document
          </button>
        )}
      </div>

      {/* Organization & Customs Broker Info Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-1">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Building2 className="h-4 w-4 text-sky-400" />
            Client Account &amp; Customs Info
          </div>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Organization</dt>
              <dd className="font-semibold text-white">
                {organization.name} ({organization.org_id})
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Default PO #</dt>
              <dd className="font-mono font-semibold text-sky-300">
                {organization.default_po_number || '-'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Customs Broker</dt>
              <dd className="font-semibold text-white">
                {organization.customs_broker_name || '-'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-400">Broker Email</dt>
              <dd className="text-sky-400">
                {organization.customs_broker_email ? (
                  <a
                    href={`mailto:${organization.customs_broker_email}`}
                    className="hover:underline"
                  >
                    {organization.customs_broker_email}
                  </a>
                ) : (
                  '-'
                )}
              </dd>
            </div>
          </dl>
        </div>

        {/* Forms & PDFs Hub */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <FileText className="h-4 w-4 text-emerald-400" />
              Forms &amp; Reference Documents ({documents.length})
            </div>
            {isAdmin && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetDocuments}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  title="Restore default form list"
                >
                  <RotateCcw className="h-3 w-3" />
                  Defaults
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDoc({ open: true, doc: null })}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {documents.map((doc) => {
              const isSpreadsheet =
                doc.fileName.toLowerCase().endsWith('.xlsx') ||
                doc.fileName.toLowerCase().endsWith('.xls') ||
                Boolean(doc.googleSheetsUrl);
              return (
                <div
                  key={doc.id}
                  className="group relative flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 transition hover:border-sky-500/40 hover:bg-slate-800/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-300">
                        {doc.category}
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setEditingDoc({ open: true, doc })}
                          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                          title="Update form"
                          aria-label={`Update ${doc.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex items-start gap-1.5 text-xs font-bold text-white">
                      {isSpreadsheet && (
                        <FileSpreadsheet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      )}
                      <span>{doc.title}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {doc.description}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2.5">
                    {doc.googleSheetsUrl && (
                      <a
                        href={doc.googleSheetsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Demo Dataset <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      download={doc.fileName.toLowerCase().endsWith('.xlsx') ? doc.fileName : undefined}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25"
                    >
                      {doc.fileName.toLowerCase().endsWith('.xlsx') ? (
                        <>
                          Download .xlsx <Download className="h-3 w-3" />
                        </>
                      ) : (
                        <>
                          Open File <ExternalLink className="h-3 w-3" />
                        </>
                      )}
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Operational Checklists */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap gap-2">
            {OPERATIONAL_CHECKLISTS.map((cl) => (
              <button
                key={cl.id}
                type="button"
                onClick={() => setSelectedId(cl.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedId === cl.id
                    ? 'bg-sky-600 text-white shadow'
                    : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                }`}
              >
                {cl.title}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={resetActiveChecklist}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Checklist
          </button>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <div>
              <h2 className="text-base font-bold text-white">{activeChecklist.title}</h2>
              <p className="text-slate-400">{activeChecklist.subtitle}</p>
            </div>
            <div className="text-right">
              <div className="font-bold text-emerald-300">
                {doneCount} / {allItems.length} ({pct}%)
              </div>
              <div className="text-[11px] text-slate-400">Verified</div>
            </div>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-950">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {activeChecklist.sections.map((section) => (
              <div
                key={section.title}
                className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4"
              >
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-sky-400">
                  {section.title}
                </h3>
                <div className="space-y-2">
                  {section.items.map((item) => {
                    const checked = Boolean(checkedMap[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                          checked
                            ? 'bg-emerald-500/10 text-slate-400 line-through'
                            : 'text-slate-200 hover:bg-slate-800/70'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <span className="w-12 shrink-0 font-mono font-bold text-sky-300 no-underline">
                          {item.requiredQty}
                        </span>
                        <span className="flex-1">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {editingDoc.open && (
        <FormDocumentModal
          document={editingDoc.doc}
          onSave={handleSaveDocument}
          onDelete={handleDeleteDocument}
          onClose={() => setEditingDoc({ open: false, doc: null })}
        />
      )}
    </div>
  );
};
