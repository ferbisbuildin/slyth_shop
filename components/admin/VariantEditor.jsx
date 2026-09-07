'use client';

import { useId, useState } from 'react';
import { Plus, X } from 'lucide-react';

import Input from '@/components/ui/Input';

/**
 * Add, rename, restock and remove a product's sizes.
 *
 * Rows are submitted as three parallel families of field, indexed by a counter
 * that only ever increases:
 *
 *   variant_id_<n>    the existing row's uuid, or '' for a size being added
 *   variant_size_<n>  the size label
 *   variant_stock_<n> the quantity
 *
 * Removing a row in the UI keeps its hidden id field but blanks the size, which
 * is how the server is told to delete it (see parseVariantRows). Dropping the
 * row from the DOM entirely would instead read as "not submitted", and the
 * server cannot distinguish that from a field the browser never sent.
 *
 * The index is a stable per-row key, never the array position: reusing the
 * position renumbers every field below a removal, and React reuses the DOM node
 * so the value the admin typed lands on a different row.
 */
export default function VariantEditor({ variants = [] }) {
  const groupId = useId();

  const [rows, setRows] = useState(() =>
    variants.map((v, i) => ({
      key: i,
      id: v.id,
      size: v.size,
      stock: String(v.stock_qty ?? 0),
      removed: false,
    })),
  );
  const [nextKey, setNextKey] = useState(variants.length);

  const addRow = () => {
    setRows((prev) => [...prev, { key: nextKey, id: '', size: '', stock: '0', removed: false }]);
    setNextKey((n) => n + 1);
  };

  const patchRow = (key, patch) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const removeRow = (key) =>
    setRows((prev) =>
      prev
        // A row that was never saved can just leave. One with an id must stay
        // in the DOM, blanked, so the server hears about the deletion.
        .filter((r) => !(r.key === key && !r.id))
        // `size` is blanked because that is the delete signal, so the label is
        // kept separately for the undo row to name what is going.
        .map((r) => (r.key === key ? { ...r, removed: true, sizeLabel: r.size, size: '' } : r)),
    );

  const undoRemove = (key) => patchRow(key, { removed: false });

  const visible = rows.filter((r) => !r.removed);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {rows.map((row) =>
          row.removed ? (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/3 px-4 py-3"
            >
              {/* Blank size = delete, but the id must still reach the server. */}
              <input type="hidden" name={`variant_id_${row.key}`} value={row.id} />
              <input type="hidden" name={`variant_size_${row.key}`} value="" />
              <p className="text-xs text-zinc-400">
                Size <span className="font-semibold text-zinc-200">{row.sizeLabel ?? row.id}</span> will be
                removed when you save.
              </p>
              <button
                type="button"
                onClick={() => undoRemove(row.key)}
                className="focus-ring rounded-full px-3 py-1 text-micro font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
              >
                Undo
              </button>
            </div>
          ) : (
            <div key={row.key} className="flex items-end gap-3">
              <input type="hidden" name={`variant_id_${row.key}`} value={row.id} />

              <Input
                label="Size"
                id={`${groupId}-size-${row.key}`}
                name={`variant_size_${row.key}`}
                value={row.size}
                onChange={(e) => patchRow(row.key, { size: e.target.value })}
                placeholder="e.g. XL"
                className="flex-1"
                required
              />

              <Input
                label="Stock"
                id={`${groupId}-stock-${row.key}`}
                name={`variant_stock_${row.key}`}
                type="number"
                min="0"
                step="1"
                value={row.stock}
                onChange={(e) => patchRow(row.key, { stock: e.target.value })}
                className="w-28"
              />

              <button
                type="button"
                onClick={() => removeRow(row.key)}
                disabled={visible.length === 1}
                title={
                  visible.length === 1
                    ? 'A product needs at least one size.'
                    : `Remove size ${row.size || '(blank)'}`
                }
                aria-label={`Remove size ${row.size || '(blank)'}`}
                className="focus-ring mb-1 rounded-xl border border-white/10 bg-white/5 p-3 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ),
        )}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-red-500/40 hover:text-white motion-reduce:transition-none"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add a size
      </button>
    </div>
  );
}
