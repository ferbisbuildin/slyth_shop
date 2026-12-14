import Link from 'next/link';

import { requireAdmin } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Badge from '@/components/ui/Badge';
import { toggleResolved } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  await requireAdmin();
  const { data: messages, error } = await createServiceClient()
    .from('support_messages')
    .select('*')
    .order('resolved', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) console.error('[admin/messages]', error.message);

  const open = (messages ?? []).filter((m) => !m.resolved).length;

  return (
    <div className="space-y-6">
      <div>
        <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
          {open} open
        </span>
        <PageTitle as="h1">Messages</PageTitle>
      </div>

      {(messages ?? []).length === 0 && (
        <Panel className="p-6 text-xs text-zinc-400">No messages yet.</Panel>
      )}

      {(messages ?? []).map((m) => (
        <Panel key={m.id} className={`space-y-3 p-5 ${m.resolved ? 'opacity-60' : ''}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="text-xs">
              <p className="font-semibold text-white">{m.name}</p>
              <a href={`mailto:${m.email}`} className="text-red-400 hover:text-white">{m.email}</a>
              {m.order_ref && (
                <Link href={`/admin/orders/${m.order_ref}`} className="ml-3 font-mono text-zinc-400 hover:text-white">
                  {m.order_ref}
                </Link>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-micro text-zinc-500">
                {new Date(m.created_at).toLocaleString('en-IN')}
              </span>
              <Badge variant={m.resolved ? 'neutral' : 'accent'}>{m.resolved ? 'Resolved' : 'Open'}</Badge>
            </div>
          </div>
          <p className="whitespace-pre-line text-xs text-zinc-300">{m.message}</p>
          <form action={toggleResolved}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="resolved" value={String(!m.resolved)} />
            <button type="submit" className="text-micro font-semibold uppercase tracking-wider text-zinc-400 hover:text-white">
              {m.resolved ? 'Reopen' : 'Mark resolved'}
            </button>
          </form>
        </Panel>
      ))}
    </div>
  );
}
