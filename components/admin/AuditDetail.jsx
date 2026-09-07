'use client';

import { useState } from 'react';

/**
 * The `detail` jsonb of one audit row.
 *
 * Shapes vary by action -- a product update carries before/after, a refund
 * carries an amount and a reason -- so this shows a short summary and reveals
 * the raw JSON on demand rather than pretending every entry has the same
 * fields.
 *
 * Rendered as text, never as markup: these values originate from admin form
 * input and gateway payloads, and an audit viewer that interprets its own log
 * is a way to attack whoever reads it.
 */
function summarise(detail) {
  if (!detail || typeof detail !== 'object') return null;

  const parts = [];

  if (detail.amount_paise != null) {
    parts.push(`₹${(Number(detail.amount_paise) / 100).toFixed(2)}`);
  }
  if (detail.name) parts.push(String(detail.name));
  if (detail.from && detail.to) parts.push(`${detail.from} → ${detail.to}`);
  if (detail.tracking) parts.push(`tracking ${detail.tracking}`);
  if (detail.reason) parts.push(String(detail.reason));
  if (detail.rows != null) parts.push(`${detail.rows} rows`);

  // A price change is the single most useful thing to see without expanding.
  if (detail.before?.price_paise != null && detail.after?.price_paise != null) {
    const before = Number(detail.before.price_paise);
    const after = Number(detail.after.price_paise);
    if (before !== after) {
      parts.push(`₹${(before / 100).toFixed(2)} → ₹${(after / 100).toFixed(2)}`);
    }
  }

  if (detail.error) parts.push(String(detail.error));

  return parts.length ? parts.join(' · ') : null;
}

export default function AuditDetail({ detail }) {
  const [open, setOpen] = useState(false);

  if (detail == null) return <span className="text-zinc-600">—</span>;

  const summary = summarise(detail);

  return (
    <div className="max-w-md space-y-1">
      {summary && <p className="truncate text-zinc-300">{summary}</p>}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="focus-ring rounded text-micro uppercase tracking-wider text-zinc-500 hover:text-zinc-300"
      >
        {open ? 'Hide' : summary ? 'Full detail' : 'Show detail'}
      </button>

      {open && (
        <pre className="max-h-64 overflow-auto rounded-lg border border-white/10 bg-black/45 p-3 text-micro leading-relaxed text-zinc-300">
          {JSON.stringify(detail, null, 2)}
        </pre>
      )}
    </div>
  );
}
