'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2 } from 'lucide-react';

import { updateProduct, deleteProduct } from '@/app/admin/(dashboard)/products/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';
import CategorySelector from '@/components/admin/CategorySelector';
import MultiImageUploader from '@/components/admin/MultiImageUploader';

export default function ProductForm({ product }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateProduct, null);
  const [deleteState, deleteAction, deletePending] = useActionState(deleteProduct, null);

  useEffect(() => {
    if (deleteState?.ok) {
      router.push('/admin/products');
    }
  }, [deleteState, router]);

  // The form takes rupees; the server converts to integer paise. Never show a
  // paise figure in an input -- an admin typing "189900" meaning ₹1,899 is
  // exactly the hundredfold error the paise invariant exists to prevent.
  const rupees = (paise) => (paise == null ? '' : (Number(paise) / 100).toString());

  return (
    <div className="space-y-6">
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
            <CategorySelector defaultValue={product.category} name="category" />
            <Input label="Collection" name="collection" defaultValue={product.collection} required />
          </div>

          <div>
            <Input label="Badge" name="badge" defaultValue={product.badge ?? ''} placeholder="e.g. New Arrival" />
          </div>

          <div className="pt-2">
            <MultiImageUploader
              name="imageUrl"
              label="Product Images Gallery"
              defaultImages={product.images}
              defaultValue={product.image_url}
              required
            />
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

        {deleteState?.error && (
          <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
            {deleteState.error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <Button type="submit" disabled={pending} icon={Save} size="lg">
            {pending ? 'Saving…' : 'Save Changes'}
          </Button>

          <form
            action={deleteAction}
            onSubmit={(e) => {
              if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={product.id} />
            <button
              type="submit"
              disabled={deletePending}
              className="focus-ring inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-red-400 hover:bg-red-500/20 transition cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              {deletePending ? 'Deleting…' : 'Delete Product'}
            </button>
          </form>
        </div>
      </form>
    </div>
  );
}
