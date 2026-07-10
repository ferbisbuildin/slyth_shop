/**
 * The smaller the text, the wider the tracking. Badges are the smallest thing
 * on the page and therefore the widest-tracked: text-micro (9px) with
 * tracking-widest. See docs/DESIGN_SYSTEM.md §3.
 *
 * `accent` is the only variant that uses red. Red is an event, not a theme
 * colour -- it marks something happening. Reach for `neutral` by default.
 */
const VARIANTS = {
  accent: 'border-red-500/20 bg-red-500/10 text-red-200',
  neutral: 'border-white/10 bg-black/45 text-zinc-300',
  sale: 'border-red-500/40 bg-red-500/10 text-red-300',
};

export default function Badge({ variant = 'neutral', className = '', children }) {
  return (
    <span
      className={[
        'inline-block rounded-full border px-3 py-1',
        'text-micro uppercase tracking-widest',
        VARIANTS[variant],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
