'use client';

import { useActionState } from 'react';
import Link from 'next/link';

import { updatePassword } from '@/app/(shop)/login/actions';

import Button from './ui/Button';
import Input from './ui/Input';
import PageTitle from './ui/PageTitle';
import Panel from './ui/Panel';

/**
 * Set a new password, after arriving from a recovery link.
 *
 * No "current password" field: the flow exists precisely because the customer
 * does not know it. Possession of the emailed link, exchanged for a session by
 * /auth/callback, is what authorises the change.
 */
export default function PasswordForm({ email }) {
  const [state, formAction, pending] = useActionState(updatePassword, null);

  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <Panel className="space-y-6 p-8">
        <div className="text-center">
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
            Slyth
          </span>
          <PageTitle as="h1" className="mt-2 text-3xl md:text-3xl">
            New Password
          </PageTitle>
          {email && (
            <p className="mt-2 break-all text-xs text-zinc-500">for {email}</p>
          )}
        </div>

        {state?.success ? (
          <div className="space-y-4 text-center">
            <p className="rounded-xl border border-green-500/25 bg-green-500/10 p-3 text-xs text-green-300">
              {state.success}
            </p>
            <Link
              href="/account"
              className="inline-block rounded-full bg-red-600 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500"
            >
              Go to Your Account
            </Link>
          </div>
        ) : (
          <form action={formAction} className="space-y-4">
            <Input
              label="New Password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
            <Input
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Repeat your new password"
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
              {pending ? 'Saving…' : 'Update Password'}
            </Button>
          </form>
        )}
      </Panel>
    </section>
  );
}
