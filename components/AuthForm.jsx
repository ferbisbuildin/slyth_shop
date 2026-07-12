'use client';

import { useActionState, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { signIn, signUp } from '@/app/(shop)/login/actions';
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
  const [mode, setMode] = useState('signin'); // signin | signup

  const action = mode === 'signin' ? signIn : signUp;
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <Panel className="space-y-6 p-8">
        <div className="text-center">
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
            Slyth
          </span>
          <PageTitle as="h1" className="mt-2 text-3xl md:text-3xl">
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </PageTitle>
        </div>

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

          <Input
            label="Password"
            name="password"
            type="password"
            required
            minLength={mode === 'signup' ? 8 : undefined}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            placeholder="••••••••"
          />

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
                : 'Create Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-zinc-400">
          {mode === 'signin' ? 'No account yet?' : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
            className="focus-ring rounded font-semibold text-red-400 hover:text-white"
          >
            {mode === 'signin' ? 'Create one' : 'Sign in'}
          </button>
        </p>
      </Panel>
    </section>
  );
}
