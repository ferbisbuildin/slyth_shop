import { forwardRef } from 'react';

/**
 * Every control in Slyth is a pill. rounded-full appears 114 times across the
 * original components with no exceptions -- see docs/DESIGN_SYSTEM.md §4.
 *
 * The primary button resting at red-600 and brightening to red-500 on hover is
 * deliberate and inverted from the usual convention: on a near-black page,
 * brightness reads as approach. Do not "fix" it to darken on hover.
 */
const VARIANTS = {
  primary:
    'bg-red-600 text-white hover:bg-red-500 hover:shadow-[0_0_25px_rgba(239,68,68,0.35)]',
  secondary:
    'border border-white/10 bg-white/5 text-zinc-200 hover:border-red-500/30 hover:text-white',
  ghost: 'text-zinc-400 hover:text-white',
  danger:
    'border border-red-500/25 bg-red-500/10 text-red-300 hover:bg-red-500/20',
};

const SIZES = {
  sm: 'px-4 py-2 text-micro',
  md: 'px-5 py-2.5 text-xs',
  lg: 'px-7 py-3.5 text-xs',
};

const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    type = 'button',
    icon: Icon = null,
    iconPosition = 'right',
    className = '',
    children,
    ...props
  },
  ref,
) {
  const iconEl = Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null;

  return (
    <button
      ref={ref}
      // Explicit, because a <button> inside a <form> defaults to submit and
      // silently posts the form. Callers opt in to submit.
      type={type}
      className={[
        'focus-ring inline-flex items-center justify-center gap-2 rounded-full',
        'font-semibold uppercase tracking-wider',
        'transition duration-300 motion-reduce:transition-none',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-none',
        VARIANTS[variant],
        SIZES[size],
        className,
      ].join(' ')}
      {...props}
    >
      {iconPosition === 'left' && iconEl}
      {children}
      {iconPosition === 'right' && iconEl}
    </button>
  );
});

export default Button;
