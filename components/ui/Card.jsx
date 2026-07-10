/**
 * A nested surface. Lifts from bg-white/3 to bg-white/5 on hover when
 * interactive; static cards should pass interactive={false} so a mouse-over
 * does not suggest an affordance that is not there.
 */
export default function Card({
  as: Tag = 'div',
  interactive = true,
  className = '',
  children,
  ...props
}) {
  return (
    <Tag
      className={[
        'rounded-modal border border-white/8 bg-white/3',
        interactive
          ? 'transition duration-300 motion-reduce:transition-none hover:border-red-500/30 hover:bg-white/5'
          : '',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </Tag>
  );
}
