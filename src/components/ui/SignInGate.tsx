import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';

interface SignInGateProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  onRequestReset: (email: string) => Promise<{ error: string | null }>;
}

export const SignInGate: React.FC<SignInGateProps> = ({
  theme,
  onToggleTheme,
  onSignIn,
  onRequestReset,
}) => {
  const [mode, setMode] = useState<'signin' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        const res = await onSignIn(email.trim(), password);
        if (res.error) setError(res.error);
      } else {
        const res = await onRequestReset(email.trim());
        if (res.error) {
          setError(res.error);
        } else {
          setResetSent(true);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <button
        type="button"
        onClick={onToggleTheme}
        className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 shadow hover:bg-slate-800"
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {theme === 'dark' ? (
          <>
            <Sun className="h-4 w-4 text-amber-400" />
            <span>Light</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4 text-sky-400" />
            <span>Dark</span>
          </>
        )}
      </button>
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-[#c82b43]/50 bg-slate-900 p-2 shadow-xl shadow-sky-950/60">
            <img
              src="/assets/CoreSync-logo.png"
              alt="CoreSync Logistics"
              className="h-full w-full object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
            CoreSync Logistics
          </h1>
          <p className="mt-1 text-sm text-sky-400">NovaMed Inventory &amp; Client Portal</p>
        </div>

        {/* Auth Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 shadow-2xl">
          <div className="NovaMed-accent-bar h-1 w-full" />
          <div className="p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              {mode === 'signin' ? <Lock className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {mode === 'signin' ? 'Sign In to Portal' : 'Reset Your Password'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'signin'
                  ? 'Authorized CoreSync Admin and NovaMed accounts only'
                  : 'We will email you a secure password reset link'}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {resetSent ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                <div className="flex items-center gap-2 font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Reset Link Sent
                </div>
                <p className="mt-1.5 leading-relaxed text-emerald-200/90">
                  Check <strong>{email}</strong> for a password reset link. Once you set a new
                  password, you will be signed straight into the portal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResetSent(false);
                  setMode('signin');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="signin-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="signin-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@NovaMed.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {mode === 'signin' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="signin-password"
                      className="text-xs font-semibold text-slate-300"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setMode('reset');
                      }}
                      className="text-xs font-medium text-sky-400 hover:text-sky-300"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="signin-password"
                    required
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-sky-600 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-900/30 transition hover:bg-sky-500 disabled:opacity-50"
              >
                {loading
                  ? mode === 'signin'
                    ? 'Signing in...'
                    : 'Sending reset link...'
                  : mode === 'signin'
                  ? 'Sign In'
                  : 'Send Password Reset Link'}
              </button>

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('signin');
                  }}
                  className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-medium text-slate-400 hover:text-slate-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign In
                </button>
              )}
            </form>
          )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-center text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-sky-500/70" />
          <span>Private invitation-only client portal</span>
        </div>
      </div>
    </div>
  );
};
