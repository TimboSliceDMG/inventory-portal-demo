import React, { useState } from 'react';
import { FileText, Link2, Save, Trash2, Upload, X } from 'lucide-react';
import type { PortalDocument } from '../../types/inventory';

interface FormDocumentModalProps {
  document: PortalDocument | null;
  onSave: (doc: PortalDocument) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const CATEGORIES: PortalDocument['category'][] = [
  'Form',
  'Template',
  'Checklist',
  'Manual',
  'SOP',
];

export const FormDocumentModal: React.FC<FormDocumentModalProps> = ({
  document: existingDoc,
  onSave,
  onDelete,
  onClose,
}) => {
  const isNew = !existingDoc;
  const [title, setTitle] = useState(existingDoc?.title ?? '');
  const [category, setCategory] = useState<PortalDocument['category']>(
    existingDoc?.category ?? 'Form'
  );
  const [description, setDescription] = useState(existingDoc?.description ?? '');
  const [url, setUrl] = useState(existingDoc?.url ?? '');
  const [fileName, setFileName] = useState(existingDoc?.fileName ?? '');
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState(existingDoc?.googleSheetsUrl ?? '');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setUploadError(
        'File is over 2 MB. For large files, upload to Google Drive and paste the link below.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrl(reader.result);
        setFileName(file.name);
        if (!title.trim()) {
          setTitle(file.name.replace(/\.[^.]+$/, ''));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const finalUrl = url.trim() || googleSheetsUrl.trim();
    if (!finalUrl) {
      setUploadError('Please provide a file upload, download URL, or Demo Dataset link.');
      return;
    }

    const nextDoc: PortalDocument = {
      id: existingDoc?.id ?? `doc-${Date.now()}`,
      title: title.trim(),
      category,
      description: description.trim(),
      url: finalUrl,
      fileName: fileName.trim() || title.trim(),
      googleSheetsUrl: googleSheetsUrl.trim() || undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSave(nextDoc);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {isNew ? 'Add Portal Form or Document' : 'Update Form Details'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Attach a file, paste a download path, or link directly to Demo Dataset / Drive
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

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Form / Document Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., NovaMed Lab Request Form"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PortalDocument['category'])}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of when and how this form is used..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Link2 className="h-3.5 w-3.5 text-emerald-400" />
              Demo Dataset / Drive Live Link (optional)
            </label>
            <input
              type="url"
              value={googleSheetsUrl}
              onChange={(e) => setGoogleSheetsUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-300">
                Downloadable File URL or Upload (.xlsx, .pdf, .docx)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20">
                <Upload className="h-3 w-3" />
                Upload File
                <input
                  type="file"
                  accept=".pdf,.xlsx,.xls,.csv,.docx,.doc"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              value={url.startsWith('data:') ? `[Uploaded File: ${fileName}]` : url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/docs/Lab-Template-Request-Form.xlsx or https://..."
              className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <div className="mt-2">
              <label className="mb-1 block text-[11px] text-slate-400">Display File Name</label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="Lab Template Request Form.xlsx"
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          {uploadError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {uploadError}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-800 pt-4">
            {!isNew && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(existingDoc.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Form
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
                {isNew ? 'Add Form' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
