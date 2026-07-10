/**
 * Cinzel, uppercase, 0.2em tracking, with a hairline rule beneath. The rule is
 * part of the heading rather than a separate <hr> the caller must remember:
 * 67 uses of font-cinzel in the original code, and the ones that were section
 * headings all carried `border-b border-white/5`.
 *
 * The border is /5 -- a divider, the quietest of the three weights. An /8 would
 * read as a card edge and an /10 as something interactive.
 */
export default function SectionHeading({ as: Tag = 'h3', className = '', children }) {
  return (
    <Tag
      className={[
        'border-b border-white/5 pb-2',
        'font-cinzel text-xs font-bold uppercase tracking-[0.2em] text-white',
        className,
      ].join(' ')}
    >
      {children}
    </Tag>
  );
}
