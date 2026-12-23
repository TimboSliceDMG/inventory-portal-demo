import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { ManagedUser, UserRole } from '../../types/inventory';

interface TeamAccessModalProps {
  currentUserId: string | null;
  orgId: string;
  orgName: string;
  managerCcEmail: string;
  isSupabaseConfigured: boolean;
  getAccessToken: () => Promise<string | null>;
  onSaveManagerCc: (emails: string) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
  onClose: () => void;
}

export const TeamAccessModal: React.FC<TeamAccessModalProps> = ({
  currentUserId,
  orgId,
  orgName,
  managerCcEmail,
  isSupabaseConfigured,
  getAccessToken,
  onSaveManagerCc,
  onNotify,
  onClose,
}) => {
  const [ccDraft, setCcDraft] = useState(managerCcEmail);
  const [savingCc, setSavingCc] = useState(false);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [mode, setMode] = useState<'invite' | 'password'>('invite');
  const [tempPassword, setTempPassword] = useState('');

  const fetchUsers = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setLoadingList(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setError('Sign in as a CoreSync Admin to manage live portal users.');
        return;
      }
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        users?: ManagedUser[];
        error?: string;
      } | null;

      if (!res.ok || !payload?.ok) {
        throw new Error(
          payload?.error ||
            'User management API unavailable. Run with `netlify dev` or deploy to Netlify with SUPABASE_SERVICE_ROLE_KEY.'
        );
      }
      setUsers(payload.users ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load portal users.');
    } finally {
      setLoadingList(false);
    }
  }, [getAccessToken, isSupabaseConfigured]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        setError('Sign in as a CoreSync Admin to invite users.');
        return;
      }

      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          role,
          orgId,
          mode,
          tempPassword: mode === 'password' ? tempPassword : undefined,
          redirectTo: window.location.origin,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !payload?.ok) {
        throw new Error(payload?.error || 'Could not add user.');
      }

      onNotify(
        mode === 'invite'
          ? `Invite email sent to ${email.trim()}.`
          : `Created account for ${email.trim()}.`,
        'success'
      );
      setFullName('');
      setEmail('');
      setTempPassword('');
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (user: ManagedUser) => {
    if (!window.confirm(`Revoke portal access for ${user.full_name || user.email}?`)) return;
    setDeletingId(user.id);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id }),
      });
      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!res.ok || !payload?.ok) {
        throw new Error(payload?.error || 'Could not remove user.');
      }
      onNotify(`Removed access for ${user.email}.`, 'info');
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove user.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-800 bg-slate-900 shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Team &amp; Portal Access</h2>
              <p className="text-xs text-slate-400">
                Invite {orgName} members or CoreSync Admins and manage email CC settings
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

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              Interactive Demo Mode is active. Connect Supabase and deploy to Netlify (with{' '}
              <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>) to send live invites.
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Client Manager CC Setting */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-400 uppercase">
              <Mail className="h-3.5 w-3.5" />
              {orgName} Manager CC (Ask CoreSync Requests)
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Automatically CC one or more client managers (comma-separated) on all Ask CoreSync requests sent from the portal.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={ccDraft}
                onChange={(e) => setCcDraft(e.target.value)}
                placeholder="e.g., manager@NovaMed.com, director@NovaMed.com"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={savingCc}
                onClick={async () => {
                  setSavingCc(true);
                  try {
                    await onSaveManagerCc(ccDraft);
                  } finally {
                    setSavingCc(false);
                  }
                }}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingCc ? 'Saving...' : 'Save Manager CC'}
              </button>
            </div>
          </div>

          {/* Add User Form */}
          <form
            onSubmit={handleAddUser}
            className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
              <UserPlus className="h-4 w-4" />
              Add New Portal User
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Full Name</label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane.doe@NovaMed.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Access Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                >
                  <option value="client">{orgName} Member (Read-Only)</option>
                  <option value="admin">CoreSync Admin (Full Access)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Onboarding Method
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('invite')}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      mode === 'invite'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email Invite
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('password')}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      mode === 'password'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Temp Password
                  </button>
                </div>
              </div>
            </div>

            {mode === 'password' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Temporary Password (min 8 characters)
                </label>
                <input
                  required
                  minLength={8}
                  type="text"
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  placeholder="Create an initial password to share"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white shadow hover:bg-sky-500 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {submitting
                ? mode === 'invite'
                  ? 'Sending Invite...'
                  : 'Creating Account...'
                : mode === 'invite'
                ? 'Send Portal Invite Email'
                : 'Create Portal Account'}
            </button>
          </form>

          {/* Active Users List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Authorized Users ({users.length})
              </h3>
              <button
                type="button"
                disabled={loadingList || !isSupabaseConfigured}
                onClick={() => void fetchUsers()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {loadingList && users.length === 0 ? (
              <div className="rounded-xl border border-slate-800 p-6 text-center text-xs text-slate-400">
                Loading users...
              </div>
            ) : users.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                No users loaded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-800 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/60">
                {users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-white">
                            {u.full_name || u.email}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              u.role === 'admin'
                                ? 'bg-sky-500/15 text-sky-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {u.role === 'admin' && <Shield className="h-2.5 w-2.5" />}
                            {u.role === 'admin' ? 'CoreSync Admin' : `${orgName} Client`}
                          </span>
                          {isSelf && (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                              You
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span className="truncate">{u.email}</span>
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            {u.last_sign_in_at ? (
                              <>
                                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                Last sign-in:{' '}
                                {new Date(u.last_sign_in_at).toLocaleDateString('en-US')}
                              </>
                            ) : (
                              <>
                                <Clock className="h-3 w-3 text-amber-400" />
                                Invite pending
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      {!isSelf && (
                        <button
                          type="button"
                          disabled={deletingId === u.id}
                          onClick={() => void handleDeleteUser(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          title="Revoke access"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Revoke
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
