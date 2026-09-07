import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Page links for a server-rendered list.
 *
 * A Server Component on purpose: the page number lives in the URL, so every
 * link is a plain href and no JavaScript is needed to move between pages. The
 * caller passes the current searchParams so filters survive paging -- losing
 * the status filter on page 2 is the classic version of this bug.
 */
export default function Pagination({ basePath, page, pageCount, total, params = {} }) {
  if (pageCount <= 1) return null;

  const hrefFor = (n) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value != null && value !== '' && key !== 'page') next.set(key, String(value));
    }
    if (n > 1) next.set('page', String(n));
    const qs = next.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  // A window around the current page, so 200 pages do not render 200 links.
  const window = 2;
  const numbers = [];
  for (let n = 1; n <= pageCount; n += 1) {
    if (n === 1 || n === pageCount || (n >= page - window && n <= page + window)) {
      numbers.push(n);
    } else if (numbers[numbers.length - 1] !== '…') {
      numbers.push('…');
    }
  }

  const linkClass =
    'focus-ring inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-micro font-semibold transition duration-300 motion-reduce:transition-none';

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-micro text-zinc-500">
        Page {page} of {pageCount} · {total} total
      </p>

      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} rel="prev" aria-label="Previous page" className={`${linkClass} border border-white/10 bg-white/5 text-zinc-300 hover:text-white`}>
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span aria-hidden="true" className={`${linkClass} border border-white/5 text-zinc-700`}>
            <ChevronLeft className="h-3.5 w-3.5" />
          </span>
        )}

        {numbers.map((n, i) =>
          n === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-micro text-zinc-600">
              …
            </span>
          ) : (
            <Link
              key={n}
              href={hrefFor(n)}
              aria-label={`Page ${n}`}
              aria-current={n === page ? 'page' : undefined}
              className={[
                linkClass,
                n === page
                  ? 'border border-red-500/40 bg-red-500/10 text-red-400'
                  : 'border border-white/10 bg-white/5 text-zinc-400 hover:text-white',
              ].join(' ')}
            >
              {n}
            </Link>
          ),
        )}

        {page < pageCount ? (
          <Link href={hrefFor(page + 1)} rel="next" aria-label="Next page" className={`${linkClass} border border-white/10 bg-white/5 text-zinc-300 hover:text-white`}>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span aria-hidden="true" className={`${linkClass} border border-white/5 text-zinc-700`}>
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    </nav>
  );
}
