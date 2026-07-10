/**
 * The page-level container. rounded-[2.5rem] appeared 29 times before being
 * named --radius-panel.
 *
 * Slyth builds structure from hairlines, not fills: bg-white/3 over black is a
 * 3% wash, and the card is suggested by its border rather than built from a
 * background. Border luminance encodes interactivity -- /5 divider, /8 card
 * edge, /10 control edge. See docs/DESIGN_SYSTEM.md §2.
 */
export default function Panel({ as: Tag = 'div', className = '', children, ...props }) {
  return (
    <Tag
      className={`rounded-panel border border-white/8 bg-white/3 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
