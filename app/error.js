'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Chrome from '@/components/layout/Chrome';

export default function ErrorBoundary({ error, reset }) {
  useEffect(() => {
    // Log error internally without leaking stack trace or SQL errors to client UI
    console.error('[Application Error Boundary Caught]:', error?.message || error);
  }, [error]);

  return (
    <Chrome>
      <div className="min-h-[60vh] bg-canvas text-zinc-100 flex items-center justify-center px-4 py-16 font-sans">
        <div className="max-w-md w-full text-center space-y-6">
          <span className="font-cinzel text-label tracking-[0.4em] text-red-500 uppercase font-bold block">
            System Notice
          </span>

          <h1 className="font-gothic text-4xl md:text-5xl uppercase tracking-wider text-white filter drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
            Temporary Disruption
          </h1>

          <p className="text-sm text-zinc-400 leading-relaxed max-w-sm mx-auto">
            An unexpected error occurred while processing your request. Please attempt the action again or return to the main catalog.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="focus-ring rounded-full bg-red-600 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500 transition shadow-[0_0_15px_rgba(239,68,68,0.3)]"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="focus-ring rounded-full border border-white/10 bg-white/5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300 hover:border-red-500/40 hover:text-white transition"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    </Chrome>
  );
}
