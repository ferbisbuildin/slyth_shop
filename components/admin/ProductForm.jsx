'use client';

import { useActionState } from 'react';
import { Save } from 'lucide-react';

import { updateProduct } from '@/app/admin/products/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';

export default function ProductForm({ product }) {
  const [state, formAction, pending] = useActionState(updateProduct, null);

  // The form takes rupees; the server converts to integer paise. Never show a
  // paise figure in an input -- an admin typing "189900" meaning ₹1,899 is
  // exactly the hundredfold error the paise invariant exists to prevent.
  const rupees = (paise) => (paise == null ? '' : (Number(paise) / 100).toString());

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={product.id} />

      <Panel className="space-y-4 p-6">
        <SectionHeading>Details</SectionHeading>

        <Input label="Name" name="name" defaultValue={product.name} required />

        <div>
          <label
            htmlFor="description"
            className="mb-1 block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400"
          >
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={product.description}
            className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs text-white sm:text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Category" name="category" defaultValue={product.category} required />
          <Input label="Collection" name="collection" defaultValue={product.collection} required />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Badge" name="badge" defaultValue={product.badge ?? ''} placeholder="e.g. New Arrival" />
          <Input label="Image URL" name="imageUrl" defaultValue={product.image_url} required />
        </div>
      </Panel>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Pricing</SectionHeading>
        <p className="text-micro text-zinc-400">
          Enter prices in rupees. They are stored as integer paise.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Price (₹)"
            name="price"
            type="number"
            step="0.01"
            min="1"
            required
            defaultValue={rupees(product.price_paise)}
          />
          <Input
            label="Compare-at (₹)"
            name="compareAt"
            type="number"
            step="0.01"
            defaultValue={rupees(product.compare_at_paise)}
            placeholder="Optional"
          />
        </div>
      </Panel>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Stock by size</SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(product.variants ?? []).map((v) => (
            <Input
              key={v.id}
              label={v.size}
              name={`stock_${v.id}`}
              type="number"
              min="0"
              step="1"
              defaultValue={v.stock_qty}
            />
          ))}
        </div>
      </Panel>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Visibility</SectionHeading>
        <label className="flex cursor-pointer items-center gap-3 text-xs text-zinc-300">
          <input
            type="checkbox"
            name="active"
            defaultChecked={product.active}
            className="h-4 w-4 accent-red-500"
          />
          Show this product on the storefront
        </label>
      </Panel>

      {state?.error && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-zinc-200">
          Saved.
        </p>
      )}

      <Button type="submit" disabled={pending} icon={Save} size="lg">
        {pending ? 'Saving…' : 'Save Changes'}
      </Button>
    </form>
  );
}
