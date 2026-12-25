import React, { useState } from 'react';
import { CheckCircle2, Mail, MessageSquare, Save, Send, Tag, Users, X } from 'lucide-react';
import type { ContactContext, UserProfile } from '../../types/inventory';
import { contactPayloadSchema } from '../../lib/validation';

interface ContactAdminModalProps {
  profile: UserProfile | null;
  organizationName: string;
  defaultCcEmail?: string;
  isAdmin?: boolean;
  onSaveDefaultCc?: (emails: string) => Promise<void>;
  context?: ContactContext | null;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
  onClose: () => void;
}

const QUICK_TOPICS = [
  'Kit Availability',
  'Shipping / FedEx',
  'Restock Request',
  'General Question',
];

export const ContactAdminModal: React.FC<ContactAdminModalProps> = ({
  profile,
  organizationName,
  defaultCcEmail = '',
  isAdmin = false,
  onSaveDefaultCc,
  context,
  onNotify,
  onClose,
}) => {
  const [senderName, setSenderName] = useState(profile?.full_name || '');
  const [senderEmail, setSenderEmail] = useState(profile?.email || '');
  const [ccEmails, setCcEmails] = useState(defaultCcEmail);
  const [savingCc, setSavingCc] = useState(false);
  const [sentCcList, setSentCcList] = useState<string[]>([]);
  const [itemRef, setItemRef] = useState(context?.itemRef || '');
  const [subject, setSubject] = useState(
    context?.defaultSubject || (context?.itemRef ? `Question about ${context.itemRef}` : '')
  );
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = contactPayloadSchema.safeParse({
      senderName,
      senderEmail,
      organizationName,
      subject: subject.trim() || 'Portal Inquiry',
      message,
      itemRef,
      ccEmails,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the form fields.');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        cc?: string[];
      } | null;

      if (!res.ok || !payload?.ok) {
        throw new Error(
          payload?.error ||
            'Contact endpoint unavailable locally. Run with `netlify dev` or deploy to Netlify with RESEND_API_KEY and ADMIN_CONTACT_EMAIL.'
        );
      }

      setSentCcList(payload.cc ?? []);
      setSent(true);
      onNotify('Your message was sent directly to CoreSync Logistics.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-800 bg-slate-900 shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Contact CoreSync Admin</h2>
              <p className="text-xs text-slate-400">
                Messages go directly to CoreSync Logistics email
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {sent ? (
            <div className="space-y-5 py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Message Sent</h3>
                <p className="mt-1.5 text-sm text-slate-400">
                  Your question has been delivered to CoreSync Logistics. Replies will go straight
                  back to <strong className="text-slate-200">{senderEmail}</strong>.
                  {sentCcList.length > 0 && (
                    <>
                      {' '}
                      CC&apos;d: <strong className="text-slate-200">{sentCcList.join(', ')}</strong>.
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-sky-600 py-3 text-sm font-semibold text-white hover:bg-sky-500"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                  {error}
                </div>
              )}

              {itemRef && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs text-sky-200">
                  <span className="flex items-center gap-2 truncate">
                    <Tag className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span className="truncate font-medium">Regarding: {itemRef}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setItemRef('')}
                    className="rounded p-0.5 text-sky-300 hover:bg-sky-500/20"
                    title="Clear item reference"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Your Name
                  </label>
                  <input
                    required
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Your Email (for reply)
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      required
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="name@NovaMed.com"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  CC Client Manager (optional, comma-separated)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Users className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={ccEmails}
                      onChange={(e) => setCcEmails(e.target.value)}
                      placeholder="manager@NovaMed.com"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                  {isAdmin && onSaveDefaultCc && (
                    <button
                      type="button"
                      disabled={savingCc}
                      onClick={async () => {
                        setSavingCc(true);
                        try {
                          await onSaveDefaultCc(ccEmails);
                        } finally {
                          setSavingCc(false);
                        }
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                      title="Save as default CC for all Ask CoreSync requests"
                    >
                      <Save className="h-3.5 w-3.5 text-sky-400" />
                      {savingCc ? 'Saving...' : 'Save Default'}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Topic</label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setSubject(topic)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        subject === topic
                          ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
                <input
                  required
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject or question summary"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Message</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can CoreSync help? Include event dates, shipping address, or kit questions..."
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-900/30 transition hover:bg-sky-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending to CoreSync Admin...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
