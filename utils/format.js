import { formatPaise } from '@/lib/money';

/**
 * @deprecated Use the <Price paise={...} /> primitive.
 *
 * Kept as a thin shim while the view components are migrated. It now takes
 * **paise**, not rupees, and throws on a rupee float rather than silently
 * rendering a hundredfold error -- the old implementation, given 189900 paise,
 * happily printed "₹1,89,900".
 *
 * It also no longer accepts a currency argument. It never used one: every call
 * site passed `currency` and the function ignored it, always rendering a rupee
 * sign, while the prop was threaded through fourteen components.
 */
export const formatPrice = (paise) => formatPaise(paise);
