import { NextResponse } from 'next/server';

import { rateLimit } from '@/lib/rate-limit';
import { createServiceClient } from '@/lib/supabase/server';
import { sendEmail, adminEmail } from '@/lib/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** POST /api/support -- the Support page contact form. */
export async function POST(request) {
  const limited = await rateLimit(request, { name: 'support', limit: 3, windowMs: 10 * 60_000 });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim();
  const orderRef = String(body?.orderRef ?? '').trim();
  const message = String(body?.message ?? '').trim();

  if (!name || name.length > 80) return NextResponse.json({ error: 'Enter your name.' }, { status: 400 });
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return NextResponse.json({ error: 'Enter a valid email.' }, { status: 400 });
  }
  if (orderRef && !/^[A-Za-z0-9_-]{1,63}$/.test(orderRef)) {
    return NextResponse.json({ error: 'That order reference looks wrong.' }, { status: 400 });
  }
  if (!message || message.length > 2000) {
    return NextResponse.json({ error: 'Enter a message (up to 2000 characters).' }, { status: 400 });
  }

  const { error } = await createServiceClient()
    .from('support_messages')
    .insert({ name, email, order_ref: orderRef || null, message });

  if (error) {
    console.error('[api/support]', error.message);
    return NextResponse.json({ error: 'Could not send your message. Please try WhatsApp or email.' }, { status: 500 });
  }

  await sendEmail({
    to: adminEmail(),
    replyTo: email,
    subject: `Support message from ${name}${orderRef ? ` (${orderRef})` : ''}`,
    text: `${message}\n\n— ${name} <${email}>`,
  });

  return NextResponse.json({ ok: true });
}
