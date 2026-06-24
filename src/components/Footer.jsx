import React from 'react';
import { ArrowUp } from 'lucide-react';
import logoImg from '../assets/logo png.png';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-black border-t border-zinc-900 pt-20 pb-10 text-left relative overflow-hidden">
      
      {/* Scroll to top button */}
      <button
        onClick={scrollToTop}
        className="absolute top-10 right-10 p-3 rounded-full bg-zinc-950 border border-zinc-900 text-zinc-400 hover:text-white hover:border-red-500 transition-all duration-300 cursor-pointer shadow-md group"
      >
        <ArrowUp className="w-5 h-5 group-hover:-translate-y-0.5 transition-transform" />
      </button>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
          
          {/* Logo & About Column */}
          <div className="col-span-1 lg:col-span-2">
            <div className="flex items-center gap-2 cursor-pointer mb-6 group">
              <img src={logoImg} alt="Slyth Logo" className="h-10 w-auto object-contain group-hover:scale-105 transition-transform duration-300 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
            </div>
            <p className="font-sans text-sm text-zinc-500 leading-relaxed mb-6 max-w-sm">
              Slyth is built for those who work hard in silence and refuse to blend in. We design uncompromising fitness and lifestyle apparel that speaks for itself.
            </p>
            {/* Social Icons */}
            <div className="flex gap-4">
              {[
                {
                  icon: (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                    </svg>
                  ),
                  href: 'https://instagram.com',
                },
                {
                  icon: (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
                      <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>
                    </svg>
                  ),
                  href: 'https://youtube.com',
                },
                {
                  icon: (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
                    </svg>
                  ),
                  href: 'https://twitter.com',
                },
              ].map((social, idx) => (
                <a
                  key={idx}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full border border-zinc-900 bg-zinc-950 flex items-center justify-center text-zinc-400 hover:text-white hover:border-red-500 hover:shadow-[0_0_10px_rgba(239,68,68,0.2)] transition-all duration-300"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Links Column 1: Products */}
          <div>
            <h4 className="font-cinzel text-xs text-white tracking-widest uppercase mb-6 font-bold">
              Products
            </h4>
            <ul className="space-y-3 font-sans text-sm text-zinc-500">
              {['Tees & Tops', 'Oversized Hoodies', 'Gym Shorts', 'Workout Accessories', 'Slyth Gear'].map((item) => (
                <li key={item}>
                  <a href="#collections" className="hover:text-white transition-colors duration-300">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Links Column 2: Information */}
          <div>
            <h4 className="font-cinzel text-xs text-white tracking-widest uppercase mb-6 font-bold">
              Information
            </h4>
            <ul className="space-y-3 font-sans text-sm text-zinc-500">
              {['Size Guides', 'Shipping & Delivery', 'Returns & Exchanges', 'Affiliates', 'Contact Us'].map((item) => (
                <li key={item}>
                  <a href="#about" className="hover:text-white transition-colors duration-300">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Links Column 3: Legal */}
          <div>
            <h4 className="font-cinzel text-xs text-white tracking-widest uppercase mb-6 font-bold">
              Legal
            </h4>
            <ul className="space-y-3 font-sans text-sm text-zinc-500">
              {['Terms of Service', 'Privacy Policy', 'Cookie Policy', 'Accessibility Statement', 'Refund Policy'].map((item) => (
                <li key={item}>
                  <a href="#" className="hover:text-white transition-colors duration-300">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom copyright detail */}
        <div className="border-t border-zinc-900 pt-10 flex flex-col sm:flex-row items-center justify-between text-zinc-500 font-sans text-xs">
          <p>© 2026 SLYTH. All rights reserved.</p>
          <p className="mt-4 sm:mt-0">
            Designed for the <span className="text-red-500 font-semibold uppercase tracking-wider">Unusuals</span>.
          </p>
        </div>

      </div>
    </footer>
  );
}
