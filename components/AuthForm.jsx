'use client';

import { useActionState, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { signIn, signUp, requestPasswordReset } from '@/app/(shop)/login/actions';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import Button from './ui/Button';
import Input from './ui/Input';
import PageTitle from './ui/PageTitle';
import Panel from './ui/Panel';

/**
 * Real email/password auth and Google OAuth, replacing mock authentication.
 *
 * The password is submitted to a Server Action; it never enters client state.
 */
export default function AuthForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '';
  const [mode, setMode] = useState('signin'); // signin | signup | forgot
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');

  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true);
      setGoogleError('');
      const supabase = getSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next || '/account')}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
        },
      });
      if (error) {
        setGoogleError(error.message);
        setGoogleLoading(false);
      }
    } catch {
      setGoogleError('Google sign-in is currently initializing. Please try again.');
      setGoogleLoading(false);
    }
  };

  const ACTIONS = { signin: signIn, signup: signUp, forgot: requestPasswordReset };
  const [state, formAction, pending] = useActionState(ACTIONS[mode], null);

  // /auth/callback bounces here when an emailed link is expired or already
  // used. Without a message the customer just sees the login form again and
  // assumes the link was fake.
  const linkError = searchParams.get('error');
  const notice =
    linkError === 'link_expired' || searchParams.get('reset') === 'expired'
      ? 'That link has expired or was already used. Request a new one below.'
      : linkError === 'missing_code'
        ? 'That link was incomplete. Please request a new one.'
        : '';

  const TITLES = {
    signin: 'Sign In',
    signup: 'Create Account',
    forgot: 'Reset Password',
  };

  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <Panel className="space-y-6 p-8">
        <div className="text-center">
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
            Slyth
          </span>
          <PageTitle as="h1" className="mt-2 text-3xl md:text-3xl">
            {TITLES[mode]}
          </PageTitle>
          {mode === 'forgot' && (
            <p className="mt-2 text-xs text-zinc-400">
              We will email you a link to set a new password.
            </p>
          )}
        </div>

        {notice && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
            {notice}
          </p>
        )}

        {/* signUp with email confirmation on, and every reset request, return a
            message instead of a session. Showing the form again would leave the
            customer waiting for something that already happened. */}
        {state?.success ? (
          <div className="space-y-4 text-center">
            <p className="rounded-xl border border-green-500/25 bg-green-500/10 p-3 text-xs text-green-300">
              {state.success}
            </p>
            <button
              type="button"
              onClick={() => setMode('signin')}
              className="focus-ring rounded text-xs font-semibold text-red-400 hover:text-white"
            >
              Back to sign in
            </button>
          </div>
        ) : (
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="next" value={next} />

            {mode === 'signup' && (
              <Input label="Full Name" name="fullName" type="text" autoComplete="name" />
            )}

            <Input
              label="Email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
            />

            {mode !== 'forgot' && (
              <Input
                label="Password"
                name="password"
                type="password"
                required
                minLength={mode === 'signup' ? 8 : undefined}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                placeholder="••••••••"
              />
            )}

            {state?.error && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400"
              >
                {state.error}
              </p>
            )}

            <Button type="submit" disabled={pending} className="w-full">
              {pending
                ? 'Please wait…'
                : mode === 'signin'
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </Button>
          </form>
        )}

        {mode !== 'forgot' && !state?.success && (
          <div className="space-y-4 pt-1">
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-white/10" />
              <span className="absolute bg-[#09090c] px-3 font-cinzel text-micro uppercase tracking-widest text-zinc-500 font-bold">
                Or continue with
              </span>
            </div>

            {googleError && (
              <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
                {googleError}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="focus-ring flex w-full items-center justify-center gap-3 rounded-full border border-white/10 bg-black/45 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:border-red-500/40 hover:bg-white/5 disabled:opacity-50"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              {googleLoading ? 'Connecting to Google…' : 'Sign in with Google'}
            </button>
          </div>
        )}

        {/* Forgotten-password entry point. Without it a customer who forgot
            their password was locked out permanently -- there was no reset
            action, no callback route, and no way back to their orders. */}
        {mode === 'signin' && !state?.success && (
          <p className="text-center text-xs">
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="focus-ring rounded text-zinc-400 hover:text-white"
            >
              Forgot your password?
            </button>
          </p>
        )}

        <p className="text-center text-xs text-zinc-400">
          {mode === 'signup' ? 'Already have an account?' : 'No account yet?'}{' '}
          <button
            type="button"
            onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
            className="focus-ring rounded font-semibold text-red-400 hover:text-white"
          >
            {mode === 'signup' ? 'Sign in' : 'Create one'}
          </button>
        </p>
      </Panel>
    </section>
  );
}
