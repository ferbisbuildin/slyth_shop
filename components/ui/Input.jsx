import { forwardRef, useId } from 'react';

/**
 * Inputs are recessed: bg-black/45 sits darker than the bg-white/3 card holding
 * them. Never the reverse -- see docs/DESIGN_SYSTEM.md §2.
 *
 * The component owns its own label and error text so the association is made
 * once, correctly, rather than at every call site. A screen reader announces
 * the label on focus and the error via aria-describedby; both were absent from
 * the original forms, which used a bare <label> with no htmlFor.
 */
const Input = forwardRef(function Input(
  { label, error, id: providedId, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1 block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400"
        >
          {label}
        </label>
      )}

      <input
        ref={ref}
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={[
          'focus-ring w-full rounded-xl border bg-black/45 px-3.5 py-3',
          'text-xs text-white placeholder:text-zinc-500 sm:text-sm',
          'transition duration-300 motion-reduce:transition-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error ? 'border-red-500/60' : 'border-white/10',
        ].join(' ')}
        {...props}
      />

      {error && (
        // role="alert" so the message is announced when it appears, not only
        // when the field regains focus. zinc-400, not zinc-500: the latter is
        // roughly 4.0:1 on this surface and fails WCAG AA for body text.
        <p id={errorId} role="alert" className="mt-1.5 text-micro text-red-400">
          {error}
        </p>
      )}
    </div>
  );
});

export default Input;
