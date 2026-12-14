'use client';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useSite } from '@/components/providers/SiteProvider';
import { paragraphs, parseFaqs } from '@/lib/site-content';

function Prose({ text }) {
  return paragraphs(text).map((p, i) => (
    <p key={i} className="whitespace-pre-line">{p}</p>
  ));
}

export default function StaticPagesView({ initialTab = 'About us' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const { content } = useSite();
  const faqList = parseFaqs(content.faqs);

  const menuItems = [
    'About us',
    'FAQs',
    'Size Guide',
    'Care Instructions',
    'Shipping Policy',
    'Refund Policy',
    'Privacy Policy',
    'Terms of Service',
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
              <Prose text={content.aboutUs} />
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
              <div className="text-xs text-zinc-400 leading-normal space-y-2">
                <Prose text={content.sizeGuideIntro} />
              </div>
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
              <Prose text={content.careInstructions} />
            </div>
          )}

          {/* TAB: Shipping Policy */}
          {activeTab === 'Shipping Policy' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Shipping & Logistical Details
              </h3>
              <Prose text={content.shippingPolicy} />
            </div>
          )}

          {/* TAB: Refund Policy */}
          {activeTab === 'Refund Policy' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Refunds & Exchanges Policy
              </h3>
              <Prose text={content.refundPolicy} />
            </div>
          )}

          {/* TAB: Privacy Policy */}
          {activeTab === 'Privacy Policy' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Privacy Protection Act
              </h3>
              <Prose text={content.privacyPolicy} />
            </div>
          )}

          {/* TAB: Terms of Service */}
          {activeTab === 'Terms of Service' && (
            <div className="space-y-4 animate-fade-in text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <h3 className="font-cinzel text-base uppercase text-white font-bold tracking-widest border-b border-white/5 pb-2">
                Terms of Service
              </h3>
              <Prose text={content.termsOfService} />
            </div>
          )}

        </div>
      </div>
    </section>
  );
}
