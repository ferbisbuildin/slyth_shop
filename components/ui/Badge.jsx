/**
 * The smaller the text, the wider the tracking. Badges are the smallest thing
 * on the page and therefore the widest-tracked: text-micro (9px) with
 * tracking-widest. See docs/DESIGN_SYSTEM.md §3.
 *
 * `accent` is the only variant that uses red. Red is an event, not a theme
 * colour -- it marks something happening. Reach for `neutral` by default.
 */
const VARIANTS = {
  // Outlined: marks a state ("New Arrival", "Limited").
  accent: 'border-red-500/40 bg-red-500/10 text-red-400',
  neutral: 'border-white/10 bg-black/45 text-zinc-300',
  // Filled: the loudest thing on a product card, and the only badge that
  // asserts rather than labels. Reserve it for an actual price reduction.
  sale: 'border-red-600 bg-red-600 text-white',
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
