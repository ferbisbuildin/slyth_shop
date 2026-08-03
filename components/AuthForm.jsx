'use client';

import { useActionState, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { signIn, signUp, requestPasswordReset } from '@/app/(shop)/login/actions';
import Button from './ui/Button';
import Input from './ui/Input';
import PageTitle from './ui/PageTitle';
import Panel from './ui/Panel';

/**
 * Real email/password auth, replacing the AuthView mock that called
 * onLoginSuccess() with no verification.
 *
 * The password is submitted to a Server Action; it never enters client state.
 */
export default function AuthForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '';
  const [mode, setMode] = useState('signin'); // signin | signup | forgot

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
