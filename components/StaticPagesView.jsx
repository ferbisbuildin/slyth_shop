'use client';
import React, { useState } from 'react';
import { ChevronRight, ShieldCheck, Mail, Info, FileText } from 'lucide-react';

const faqList = [
  { q: 'How long do limited drops take to deliver?', a: 'Standard deliveries arrive in 3-5 business days. Express couriers arrive in 1-3 business days. You can track logistics timelines inside the Order Tracking tab.' },
  { q: 'What is your refund and return policy?', a: 'We accept unwashed, unworn merchandise with original tags intact for return or exchange within 7 days of delivery. Log your ticket inside Support -> Support Ticket.' },
  { q: 'How should I wash my heavy activewear?', a: 'Wash inside-out in cold water. Do not tumble dry or bleach. Wash black graphics separately. Full washing details are inside the Care Instructions tab.' },
  { q: 'When will Drop 02 restock?', a: 'SLYTH drops are manufactured in limited numbers. Once sold out, they rarely restock. Join the Newsletter to receive notifications for next drop events.' },
];

export default function StaticPagesView({ initialTab = 'About us' }) {
  const [activeTab, setActiveTab] = useState(initialTab);

  const menuItems = [
    'About us',
    'FAQs',
    'Size Guide',
    'Care Instructions',
    'Shipping Policy',
    'Refund Policy',
    'Privacy Policy',
    'Terms of Service',
    'Careers',
    'Press',
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Information Desk
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Utility Pages</h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Browse policies, care instructions, fitting charts, and answers to frequently asked questions.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        {/* Sidebar Index */}
        <aside className="rounded-modal border border-white/8 bg-white/3 p-5 h-fit space-y-1">
          {menuItems.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setActiveTab(item)}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-xs sm:text-sm transition ${
                activeTab === item
                  ? 'border border-red-500/40 bg-red-500/10 text-white font-semibold'
                  : 'border border-transparent text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span>{item}</span>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
            </button>
          ))}
        </aside>

        {/* Content Container */}
        <div className="rounded-panel border border-white/8 bg-[#09090c] p-6 sm:p-8 min-h-[400px]">
          
          {/* TAB: About Us */}
          {activeTab === 'About us' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Our Philosophy
              </h3>
              <p>
                Slyth was founded on the gym floor in 2026. Designed for athletes, riders, and rebels who train in the shadows, let performance write history, and respect speak for itself.
              </p>
              <p>
                We do not compromise. Our fabrics are custom sourced at 240+ GSM for tees and 380+ GSM for hoodies to supply structure, breathability, and heavy aesthetics.
              </p>
              <div className="rounded-2xl border border-white/8 bg-white/3 p-4 flex gap-3 mt-6">
                <ShieldCheck className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-zinc-500">
                  Every product drops in finite volumes. We do not participate in mass production. Rarity is integrated into every fiber of the SLYTH design uniform.
                </p>
              </div>
            </div>
          )}

          {/* TAB: FAQs Accordion */}
          {activeTab === 'FAQs' && (
            <div className="space-y-4 animate-fade-in">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Frequently Asked Questions
              </h3>
              <div className="space-y-3 pt-2">
                {faqList.map((faq, idx) => (
                  <details key={idx} className="group rounded-2xl border border-white/8 bg-black/45 p-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs sm:text-sm font-semibold text-white">
                      <span>{faq.q}</span>
                      <ChevronRight className="h-4 w-4 text-zinc-500 transition group-open:rotate-90" />
                    </summary>
                    <p className="mt-3 text-xs leading-relaxed text-zinc-400 border-t border-white/5 pt-3">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          )}

          {/* TAB: Size Guide */}
          {activeTab === 'Size Guide' && (
            <div className="space-y-4 animate-fade-in">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Fitting Size Chart
              </h3>
              <p className="text-xs text-zinc-400 leading-normal">
                Slyth cuts feature an oversized shoulder silhouette. If you prefer a regular fit, consider scaling down one size.
              </p>
              <div className="mt-4 overflow-hidden rounded-2xl border border-white/8">
                <table className="w-full text-left text-xs sm:text-sm text-zinc-300">
                  <thead className="bg-white/5 text-zinc-300 uppercase tracking-wider text-label">
                    <tr>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Chest Width (in)</th>
                      <th className="px-4 py-3">Front Length (in)</th>
                      <th className="px-4 py-3">Sleeve Length (in)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['S', '38" - 40"', '27.5"', '8.5"'],
                      ['M', '40" - 42"', '28.5"', '9.0"'],
                      ['L', '42" - 44"', '29.5"', '9.5"'],
                      ['XL', '44" - 46"', '30.5"', '10.0"'],
                    ].map((row) => (
                      <tr key={row[0]} className="border-t border-white/5">
                        <td className="px-4 py-3 font-semibold text-white">{row[0]}</td>
                        <td className="px-4 py-3">{row[1]}</td>
                        <td className="px-4 py-3">{row[2]}</td>
                        <td className="px-4 py-3">{row[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: Care Instructions */}
          {activeTab === 'Care Instructions' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Garment Care Instructions
              </h3>
              <p>
                To preserve print elasticity and combed cotton grains over repeat training logs:
              </p>
              <ul className="list-disc list-inside space-y-2 text-xs pt-2">
                <li><strong className="text-white">Cold Wash:</strong> Machine wash cold (30°C or below) on gentle cycles.</li>
                <li><strong className="text-white">Inside Out:</strong> Always flip graphics inside out before wash cycles.</li>
                <li><strong className="text-white">No Dryer:</strong> Hang dry in shade. Air drying preserves knit structures.</li>
                <li><strong className="text-white">Iron Safeguard:</strong> Never iron directly onto screen prints or puff labels.</li>
              </ul>
            </div>
          )}

          {/* TAB: Shipping Policy */}
          {activeTab === 'Shipping Policy' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Shipping & Logistical Details
              </h3>
              <p>
                We ship drop packages globally. Order processing takes 24 hours at Noida fulfillment centers.
              </p>
              <p>
                Standard free shipping (orders over ₹4,000) takes 3-5 business days. Air Express couriers take 1-3 business days. Tracking details are generated immediately on shipping confirmation.
              </p>
            </div>
          )}

          {/* TAB: Refund Policy */}
          {activeTab === 'Refund Policy' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Refunds & Exchanges Policy
              </h3>
              <p>
                Slyth provides a 7-day return/exchange window for drop items. Items must have tags attached, are unwashed, and are inside original pack pouches.
              </p>
              <p>
                Returns are registered by submitting help tickets inside Support tab or direct WhatsApp helpline channels. Once inspected, refunds resolve to source accounts within 3 business days.
              </p>
            </div>
          )}

          {/* TAB: Privacy Policy */}
          {activeTab === 'Privacy Policy' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Privacy Protection Act
              </h3>
              <p>
                We respect your personal records. SLYTH does not distribute, rent or barter user details to advertising brokers. Personal address indices and checkout cards are stored under standard SSL encryption.
              </p>
            </div>
          )}

          {/* TAB: Terms of Service */}
          {activeTab === 'Terms of Service' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Terms of Service
              </h3>
              <p>
                By placing orders on SLYTH design systems, you agree to drop limit guidelines (no automated bot checkout checkings, maximum 3 quantities of identical items per order) to guarantee fair distribution of limited runs.
              </p>
            </div>
          )}

        </div>
      </div>
    </section>
  );
}
