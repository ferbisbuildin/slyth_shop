/**
 * CSV generation.
 *
 * Pure, so the escaping rules can be unit tested without a route.
 *
 * Two separate escaping concerns, and conflating them is the usual bug:
 *
 *   1. CSV quoting (RFC 4180). A field containing a comma, a quote, or a
 *      newline must be wrapped in quotes, with inner quotes doubled. Get this
 *      wrong and a customer whose address contains a comma shifts every later
 *      column by one.
 *
 *   2. Formula injection. Excel and Google Sheets evaluate a cell beginning
 *      `=`, `+`, `-`, `@`, tab or carriage return as a formula. A customer
 *      who names themselves `=HYPERLINK("http://evil","Click")` has planted
 *      code that runs when the shop owner opens the export. This is not
 *      theoretical -- it is the standard attack on any "export to CSV" that
 *      contains user-supplied text, and CSV quoting alone does not stop it.
 */

/** Characters that make a spreadsheet treat a cell as a formula. */
const FORMULA_LEAD = /^[=+\-@\t\r]/;

/**
 * One CSV field: neutralised against formula injection, then RFC 4180 quoted.
 *
 * A dangerous leading character is prefixed with an apostrophe, which every
 * major spreadsheet reads as "the rest is literal text" and does not display.
 * The alternative -- stripping the character -- silently corrupts legitimate
 * data such as a phone number written `+91...`.
 */
export function csvField(value) {
  if (value == null) return '';

  let s = String(value);

  if (FORMULA_LEAD.test(s)) s = `'${s}`;

  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Rows to a CSV document.
 *
 * `columns` is `[{ key, label, get? }]`. CRLF line endings, per RFC 4180 and
 * because Excel on Windows is the likeliest consumer.
 */
export function toCsv(rows, columns) {
  const header = columns.map((c) => csvField(c.label ?? c.key)).join(',');

  const body = rows.map((row) =>
    columns
      .map((c) => csvField(c.get ? c.get(row) : row[c.key]))
      .join(','),
  );

  return [header, ...body].join('\r\n');
}

/**
 * Paise as a plain decimal string for a spreadsheet: 189900 -> "1899.00".
 *
 * No currency symbol and no thousands separator -- both turn the cell into text
 * and break every SUM the shop owner tries afterwards.
 */
export function paiseToCsvAmount(paise) {
  // Number(null) is 0 and Number('') is 0, so an absent amount would otherwise
  // export as a confident "0.00" in a money column -- a missing value and a
  // genuine zero are not the same claim.
  if (paise == null || paise === '') return '';

  const n = Number(paise);
  if (!Number.isFinite(n)) return '';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(n));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** ISO 8601, which every spreadsheet and every human can read unambiguously. */
export function toCsvDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

/**
 * A filename-safe stamp, so successive exports do not overwrite each other in
 * the browser's downloads folder.
 */
export function csvFilename(prefix, now = new Date()) {
  const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `${prefix}-${stamp}.csv`;
}
