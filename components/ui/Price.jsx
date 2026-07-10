import { formatPaise } from '@/lib/money';

/**
 * Render an integer number of paise as Indian currency.
 *
 * This component is the enforcement point for the invariant in lib/money.js:
 * money is integer paise, everywhere, and never a float of rupees. Passing a
 * rupee float here throws rather than silently rendering a rounded value.
 *
 * It replaces `formatPrice(product.price, currency)`, which took a `currency`
 * argument at all eleven of its call sites and ignored it -- always rendering
 * a rupee sign. The currency prop was threaded through fourteen components and
 * read by none of them.
 *
 * `strike` renders a compare-at price: struck through and muted, for showing
 * what an item used to cost.
 */
export default function Price({ paise, strike = false, className = '' }) {
  const text = formatPaise(paise);

  if (strike) {
    return (
      <span className={`text-zinc-400 line-through ${className}`}>
        {text}
      </span>
    );
  }

  return <span className={className}>{text}</span>;
}
