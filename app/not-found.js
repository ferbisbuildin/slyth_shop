import Link from 'next/link';
import Chrome from '@/components/layout/Chrome';

export const metadata = {
  title: '404 - Page Not Found | Slyth',
  description: 'The page you are looking for does not exist or has been moved.',
};

export default function NotFound() {
  return (
    <Chrome>
      <div className="min-h-[60vh] bg-canvas text-zinc-100 flex items-center justify-center px-4 py-16 font-sans">
        <div className="max-w-md w-full text-center space-y-6">
          <span className="font-cinzel text-label tracking-[0.4em] text-red-500 uppercase font-bold block">
            Error 404
          </span>

          <h1 className="font-gothic text-5xl md:text-7xl uppercase tracking-wider text-white filter drop-shadow-[0_0_15px_rgba(239,68,68,0.4)]">
            Lost In The Shadows
          </h1>

          <p className="text-sm text-zinc-400 leading-relaxed max-w-sm mx-auto">
            The page or drop location you requested could not be found. It may have been moved, deleted, or does not exist.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="focus-ring rounded-full bg-red-600 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500 transition shadow-[0_0_15px_rgba(239,68,68,0.3)]"
            >
              Back to Home
            </Link>
            <Link
              href="/shop"
              className="focus-ring rounded-full border border-white/10 bg-white/5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300 hover:border-red-500/40 hover:text-white transition"
            >
              Browse Catalog
            </Link>
          </div>
        </div>
      </div>
    </Chrome>
  );
}
