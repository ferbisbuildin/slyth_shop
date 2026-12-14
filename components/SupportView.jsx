'use client';
import { useState } from 'react';
import { MessageCircle, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useSite } from '@/components/providers/SiteProvider';
import { phoneDigits } from '@/lib/site-content';

export default function SupportView() {
  const { content } = useSite();
  const digits = phoneDigits(content.contactPhone);
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState('');

  // Saved server-side to support_messages (admin → Messages) and emailed to
  // the store if email is configured. It used to go nowhere.
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not send your message.');
      form.reset();
      setStatus('sent');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Assistance
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Support & Contact</h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Message us below, or reach us directly on WhatsApp, phone or email.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4 h-fit">
          <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
            Send Us a Message
          </h3>
          {status === 'sent' ? (
            <div role="status" className="rounded-2xl border border-green-500/25 bg-green-500/10 px-4 py-3 text-xs text-green-200">
              Message received. We will reply to your email soon.
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="support-name" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Your Name</label>
                  <input id="support-name" name="name" type="text" required maxLength={80} placeholder="Your full name" className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40" />
                </div>
                <div>
                  <label htmlFor="support-email" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Email Address</label>
                  <input id="support-email" name="email" type="email" required maxLength={200} placeholder="name@email.com" className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40" />
                </div>
              </div>
              <div>
                <label htmlFor="support-order" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Order Reference (optional)</label>
                <input id="support-order" name="orderRef" type="text" maxLength={63} placeholder="SLYTH_..." className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40" />
              </div>
              <div>
                <label htmlFor="support-message" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Message</label>
                <textarea id="support-message" name="message" rows={5} required maxLength={2000} placeholder="Returns, exchanges, sizing, delivery questions..." className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40 resize-none" />
              </div>
              {status === 'error' && (
                <p role="alert" className="text-xs text-red-400">{error}</p>
              )}
              <button
                type="submit"
                disabled={status === 'sending'}
                className="rounded-full bg-red-600 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500 disabled:opacity-50"
              >
                {status === 'sending' ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          )}
        </div>

        {/* Right side helper info column */}
        <div className="space-y-6 h-fit">
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 space-y-4">
            <h3 className="text-base font-bold text-white uppercase tracking-wider pb-2 border-b border-white/8">
              Instant Direct Connect
            </h3>

            <div className="space-y-4">
              <a
                href={`https://wa.me/${digits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl border border-white/5 bg-black/45 p-4 flex gap-3 items-center hover:border-red-500/40 transition text-left block w-full focus-ring"
              >
                <div className="h-10 w-10 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center shrink-0">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wide">WhatsApp Support</h4>
                  <p className="text-label text-zinc-400 mt-0.5">{content.contactPhone}</p>
                </div>
              </a>

              <a
                href={`tel:+${digits}`}
                className="rounded-2xl border border-white/5 bg-black/45 p-4 flex gap-3 items-center hover:border-red-500/40 transition text-left block w-full focus-ring"
              >
                <div className="h-10 w-10 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wide">Phone Helpline</h4>
                  <p className="text-label text-zinc-400 mt-0.5">{content.contactPhone}</p>
                </div>
              </a>

              <a
                href={`mailto:${content.contactEmail}`}
                className="rounded-2xl border border-white/5 bg-black/45 p-4 flex gap-3 items-center hover:border-red-500/40 transition text-left block w-full focus-ring"
              >
                <div className="h-10 w-10 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wide">Direct Email</h4>
                  <p className="text-label text-zinc-400 mt-0.5">{content.contactEmail}</p>
                </div>
              </a>
            </div>
          </div>

          <div className="rounded-modal border border-white/8 bg-white/3 p-5 flex gap-2">
            <ShieldCheck className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-label text-zinc-500 leading-normal">
              Messages are answered in the order they arrive. For anything urgent about an order or payment, WhatsApp is fastest.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
