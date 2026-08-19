'use client';
import React, { useState } from 'react';
import { MessageCircle, Mail, Phone, HelpCircle, Check, ShieldCheck } from 'lucide-react';

export default function SupportView() {
  // Contact Form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Tickets state
  const [tickets, setTickets] = useState([]);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [ticketSuccess, setTicketSuccess] = useState(false);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactSubmitted(true);
    setContactName('');
    setContactEmail('');
    setContactMsg('');
    setTimeout(() => setContactSubmitted(false), 5000);
  };

  const handleCreateTicket = (e) => {
    e.preventDefault();
    if (!ticketSubject) return;
    const newTkt = {
      id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      subject: ticketSubject,
      status: 'Open',
      date: 'Just now',
    };
    setTickets((prev) => [newTkt, ...prev]);
    setTicketSubject('');
    setTicketMsg('');
    setTicketSuccess(true);
    setTimeout(() => setTicketSuccess(false), 4000);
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
          Submit support tickets, connect via WhatsApp, or send inquiries directly to SLYTH helpdesk.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Left Side: Contact Form / Ticket creator */}
        <div className="space-y-6">
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
            <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
              Email Helpline Form
            </h3>
            {contactSubmitted ? (
              <div className="rounded-2xl border border-green-500/25 bg-green-500/10 px-4 py-3 text-xs text-green-200">
                Message delivered successfully! SLYTH helpdesk agents will reply within 4 hours.
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Your Name</label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Vardaan"
                      className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Email Address</label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="vardaan@example.com"
                      className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Message Description</label>
                  <textarea
                    rows={5}
                    required
                    value={contactMsg}
                    onChange={(e) => setContactMsg(e.target.value)}
                    placeholder="Enter details about shipping discrepancies, custom drops or general help..."
                    className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-red-600 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
                >
                  Send Inquiry
                </button>
              </form>
            )}
          </div>

          {/* Ticket System */}
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
            <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
              Submit Helpdesk Support Ticket
            </h3>
            {ticketSuccess ? (
              <div className="rounded-2xl border border-green-500/25 bg-green-500/10 px-4 py-3 text-xs text-green-200">
                Ticket filed successfully. Check details inside list below.
              </div>
            ) : (
              <form onSubmit={handleCreateTicket} className="space-y-4">
                <div>
                  <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Ticket Subject</label>
                  <input
                    type="text"
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="e.g. Return of Snakeprint Tee"
                    className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                  />
                </div>
                <div>
                  <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Details</label>
                  <textarea
                    rows={3}
                    value={ticketMsg}
                    onChange={(e) => setTicketMsg(e.target.value)}
                    placeholder="Describe issue (order id, fit mismatch)..."
                    className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
                >
                  File Ticket
                </button>
              </form>
            )}

            {/* Ticket List */}
            <div className="space-y-3 pt-4 border-t border-white/5">
              <span className="block text-micro uppercase tracking-widest text-zinc-400 font-bold mb-1">
                Your Support Tickets
              </span>
              {tickets.length === 0 ? (
                <p className="text-xs text-zinc-400 italic bg-black/20 p-3 rounded-xl border border-white/5">
                  No active support tickets. Submit a ticket above if you need help with an order or product.
                </p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-white/8 bg-black/45 p-4 flex justify-between items-center text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-white">#{t.id}</strong>
                        <span className="text-label text-zinc-400 font-medium truncate max-w-[150px]">{t.subject}</span>
                      </div>
                      <span className="block text-micro text-zinc-400 mt-1">Created: {t.date}</span>
                    </div>
                    <span className="rounded bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 text-micro uppercase tracking-wider text-yellow-300">
                      {t.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right side helper info column */}
        <div className="space-y-6 h-fit">
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 space-y-4">
            <h3 className="text-base font-bold text-white uppercase tracking-wider pb-2 border-b border-white/8">
              Instant Direct Connect
            </h3>

            <div className="space-y-4">
              <a
                href="https://wa.me/918439252717"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl border border-white/5 bg-black/45 p-4 flex gap-3 items-center hover:border-red-500/40 transition text-left block w-full focus-ring"
              >
                <div className="h-10 w-10 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center shrink-0">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wide">WhatsApp Support</h4>
                  <p className="text-label text-zinc-400 mt-0.5">+91 84392 52717 (Instant response)</p>
                </div>
              </a>

              <a
                href="tel:+918439252717"
                className="rounded-2xl border border-white/5 bg-black/45 p-4 flex gap-3 items-center hover:border-red-500/40 transition text-left block w-full focus-ring"
              >
                <div className="h-10 w-10 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wide">Phone Helpline</h4>
                  <p className="text-label text-zinc-400 mt-0.5">+91 84392 52717 (Tap to call)</p>
                </div>
              </a>

              <a
                href="mailto:slyth2024@gmail.com"
                className="rounded-2xl border border-white/5 bg-black/45 p-4 flex gap-3 items-center hover:border-red-500/40 transition text-left block w-full focus-ring"
              >
                <div className="h-10 w-10 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wide">Direct Email</h4>
                  <p className="text-label text-zinc-400 mt-0.5">slyth2024@gmail.com</p>
                </div>
              </a>
            </div>
          </div>

          <div className="rounded-modal border border-white/8 bg-white/3 p-5 flex gap-2">
            <ShieldCheck className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-label text-zinc-500 leading-normal">
              Ticket requests are processed chronologically. For rapid resolutions regarding drops or payment transactions, we recommend utilizing live WhatsApp channels.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
