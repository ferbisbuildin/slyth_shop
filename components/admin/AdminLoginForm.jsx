'use client';

import { useActionState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldAlert, Lock, Mail, ArrowRight, Loader2 } from 'lucide-react';
import { adminSignIn } from '@/app/admin/login/actions';

export default function AdminLoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '/admin';
  const urlError = searchParams.get('error');

  const [state, formAction, pending] = useActionState(adminSignIn, null);

  return (
    <div className="w-full max-w-md">
      {/* Portal Container */}
      <div className="rounded-2xl border border-white/10 bg-[#0e0e11] p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
        {/* Subtle Ambient Accent */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-zinc-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Security Badge Header */}
        <div className="text-center space-y-2 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/20 bg-red-500/10 text-red-400 text-[10px] font-mono uppercase tracking-[0.2em]">
            <ShieldAlert className="w-3.5 h-3.5" />
            Restricted Access
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white font-sans">
            Slyth Staff Portal
          </h1>
          <p className="text-xs text-zinc-400">
            Internal console authentication for authorized team members.
          </p>
        </div>

        {/* Error Banners */}
        {urlError === 'unauthorized' && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-red-400" />
            <span>Unauthorized access. Staff credentials required.</span>
          </div>
        )}

        {state?.error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
            <span>{state.error}</span>
          </div>
        )}

        {/* Staff Login Form */}
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="next" value={next} />

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">
              Staff Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="staff@slyth.com"
                className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-3 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">
              Security Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-3 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 transition"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={pending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/20 hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {pending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying Credentials...
                </>
              ) : (
                <>
                  Authenticate & Enter
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Security Notice Footer */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            All system access and actions are logged and audited in accordance with Slyth Information Security Protocol.
          </p>
        </div>
      </div>
    </div>
  );
}
