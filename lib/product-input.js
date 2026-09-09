/**
 * Parsing and validation for the product admin forms.
 *
 * Shared by createProduct and updateProduct so the two cannot drift: a rule
 * enforced on create but not on edit is a rule that lasts until the first time
 * someone edits a product.
 *
 * Everything here is pure -- no database, no `server-only` -- so it is unit
 * testable without a Supabase connection.
 */

import { rupeesToPaise, assertPaise, MIN_CHARGEABLE_PAISE } from './money.js';

/** Sizes offered by default on a new product. Editable afterwards. */
export const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

/** A size label: short, printable, no separators that would break an SKU. */
const SIZE_RE = /^[A-Za-z0-9][A-Za-z0-9 .\/-]{0,15}$/;

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

function text(formData, field) {
  return String(formData.get(field) ?? '').trim();
}

/**
 * Rupees from a form field, as integer paise.
 *
 * rupeesToPaise rounds rather than truncates: 19.99 * 100 is
 * 1998.9999999999998 in IEEE-754 and truncation loses a paisa on a large
 * fraction of realistic prices.
 */
export function parseRupees(value, label) {
  const raw = String(value ?? '').trim();
  if (raw === '') throw new ValidationError(`${label} is required.`);

  const n = Number(raw);
  if (!Number.isFinite(n)) throw new ValidationError(`${label} must be a number.`);
  if (n < 0) throw new ValidationError(`${label} must not be negative.`);

  try {
    return assertPaise(rupeesToPaise(n), label);
  } catch {
    // assertPaise's messages describe paise and IEEE-754; an admin typing into
    // a rupee box needs neither.
    throw new ValidationError(`${label} is not a valid amount.`);
  }
}

/**
 * An image reference: either a site-relative path or an http(s) URL.
 *
 * The scheme allowlist is the point. `javascript:` and `data:` in an src that
 * is later rendered into the storefront are a stored-XSS vector, and "only an
 * admin can set it" stops being reassuring the moment an admin session is
 * borrowed. Rejecting at the boundary costs nothing.
 */
export function parseImageUrl(value, { required = true, label = 'Image URL' } = {}) {
  const raw = String(value ?? '').trim();

  if (!raw) {
    if (required) throw new ValidationError(`${label} is required.`);
    return '';
  }

  if (raw.startsWith('/')) {
    // A protocol-relative URL (//evil.example) also starts with a slash and is
    // not a local path.
    if (raw.startsWith('//')) {
      throw new ValidationError(`${label} must be a local path or an http(s) URL.`);
    }
    return raw;
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ValidationError(`${label} must be a local path (/images/...) or a full http(s) URL.`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError(`${label} must use http or https.`);
  }

  return parsed.toString();
}

/** A whole, non-negative stock count. */
export function parseStockQty(value, label = 'Stock') {
  const raw = String(value ?? '').trim();
  if (raw === '') return 0;

  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) {
    throw new ValidationError(`${label} must be a whole number, zero or more.`);
  }
  if (n > 1_000_000) {
    throw new ValidationError(`${label} is implausibly large.`);
  }
  return n;
}

export function parseSize(value) {
  const raw = String(value ?? '').trim();
  if (!raw) throw new ValidationError('A size label cannot be blank.');
  if (!SIZE_RE.test(raw)) {
    throw new ValidationError(
      `"${raw}" is not a valid size. Use letters, numbers, spaces, . / or - (max 16 characters).`,
    );
  }
  return raw;
}

/**
 * The product's own columns, validated. Does not include variants.
 *
 * Throws ValidationError on the first problem, so the caller reports one clear
 * message rather than a list the form cannot anchor to a field anyway.
 */
export function parseProductFields(formData) {
  const name = text(formData, 'name');
  if (!name) throw new ValidationError('Name is required.');
  if (name.length > 200) throw new ValidationError('Name must be 200 characters or fewer.');

  const category = text(formData, 'category');
  if (!category) throw new ValidationError('Category is required.');

  const collection = text(formData, 'collection');
  if (!collection) throw new ValidationError('Collection is required.');

  const pricePaise = parseRupees(formData.get('price'), 'Price');
  if (pricePaise < MIN_CHARGEABLE_PAISE) {
    throw new ValidationError('Price must be at least ₹1 (PhonePe rejects less).');
  }

  const compareAtRaw = String(formData.get('compareAt') ?? '').trim();
  const compareAtPaise = compareAtRaw ? parseRupees(compareAtRaw, 'Compare-at price') : null;
  if (compareAtPaise !== null && compareAtPaise <= pricePaise) {
    // Mirrors the CHECK constraint on products.compare_at_paise. Catching it
    // here turns a 500 into a sentence.
    throw new ValidationError('Compare-at price must be higher than the price, or left blank.');
  }

  const ratingRaw = String(formData.get('rating') ?? '').trim();
  let ratingTenths = 0;
  if (ratingRaw) {
    const rating = Number(ratingRaw);
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      throw new ValidationError('Rating must be between 0 and 5.');
    }
    ratingTenths = Math.round(rating * 10);
  }

  return {
    name,
    description: text(formData, 'description'),
    price_paise: pricePaise,
    compare_at_paise: compareAtPaise,
    category,
    collection,
    color: text(formData, 'color'),
    badge: text(formData, 'badge') || null,
    image_url: parseImageUrl(formData.get('imageUrl')),
    rating_tenths: ratingTenths,
    best_seller: formData.get('bestSeller') === 'on',
    trending: formData.get('trending') === 'on',
    active: formData.get('active') === 'on',
  };
}

/**
 * Variant rows from the edit form.
 *
 * The form submits three parallel families of field:
 *   variant_id_<n>   -- existing row's uuid, or '' for a newly added row
 *   variant_size_<n> -- the size label
 *   variant_stock_<n>-- the quantity
 *
 * A row whose size is blank is treated as deleted, which is how the client
 * removes a size without needing a separate action.
 *
 * Validates every row before returning any, so a bad value in the fourth size
 * cannot leave the first three already written.
 */
export function parseVariantRows(formData) {
  const byIndex = new Map();

  for (const [key, value] of formData.entries()) {
    const m = /^variant_(id|size|stock)_(\d+)$/.exec(key);
    if (!m) continue;
    const [, part, index] = m;
    if (!byIndex.has(index)) byIndex.set(index, {});
    byIndex.get(index)[part] = value;
  }

  const rows = [];
  const seenSizes = new Set();

  for (const [index, row] of byIndex) {
    const rawSize = String(row.size ?? '').trim();
    const id = String(row.id ?? '').trim();

    // Blank size means "remove this row". A blank size with no id is an empty
    // row the admin never filled in; ignore it entirely.
    if (!rawSize) {
      if (id) rows.push({ id, deleted: true });
      continue;
    }

    const size = parseSize(rawSize);
    const key = size.toLowerCase();
    if (seenSizes.has(key)) {
      // variants has UNIQUE (product_id, size); catching the duplicate here
      // names the offending size instead of surfacing constraint 23505.
      throw new ValidationError(`Size "${size}" appears more than once.`);
    }
    seenSizes.add(key);

    rows.push({
      id: id || null,
      size,
      stock_qty: parseStockQty(row.stock, `Stock for size ${size}`),
      deleted: false,
      index: Number(index),
    });
  }

  const live = rows.filter((r) => !r.deleted);
  if (live.length === 0) {
    throw new ValidationError('A product needs at least one size.');
  }

  return rows;
}

/**
 * An SKU for a new variant. Unique in the database, so it carries the slug
 * (unique per product) and the size (unique within a product).
 */
export function skuFor(slug, size) {
  const sizePart = String(size)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug}-${sizePart}`;
}
