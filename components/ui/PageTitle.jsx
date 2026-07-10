/**
 * Metal Mania is a heavily textured display face. It is legible at text-3xl and
 * above and illegible below it, so this component fixes the size rather than
 * exposing it. All 30 uses of font-gothic in the original code were page
 * titles at exactly this size; none were smaller, and none should be.
 *
 * Renders an <h1> by default. Pass `as` only when the page already has one.
 */
export default function PageTitle({ as: Tag = 'h1', className = '', children }) {
  return (
    <Tag
      className={`font-gothic text-3xl uppercase tracking-wide text-white md:text-5xl ${className}`}
    >
      {children}
    </Tag>
  );
}
