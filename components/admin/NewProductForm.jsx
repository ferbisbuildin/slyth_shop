'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { createProduct } from '@/app/admin/(dashboard)/products/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';
import CategorySelector from '@/components/admin/CategorySelector';
import MultiImageUploader from '@/components/admin/MultiImageUploader';

export default function NewProductForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createProduct, null);

  useEffect(() => {
    if (state?.ok && state?.productId) {
      router.push(`/admin/products/${state.productId}`);
    }
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/products"
          className="focus-ring inline-flex items-center gap-1.5 rounded text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All products
        </Link>
      </div>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Product Details</SectionHeading>

        <Input label="Name" name="name" placeholder="e.g. SLYTH Oversized Heavyweight Tee" required />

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
            placeholder="Product details, fabric info, fit information..."
            className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs text-white sm:text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CategorySelector defaultValue="Tees" name="category" />
          <Input label="Collection" name="collection" placeholder="Drop 01, Riders Club, Lifters Club..." defaultValue="Drop 01" required />
        </div>

        <div>
          <Input label="Badge" name="badge" placeholder="e.g. New Arrival, Limited Edition" />
        </div>

        <div className="pt-2">
          <MultiImageUploader
            name="imageUrl"
            label="Product Images Gallery"
            defaultValue=""
            required
          />
        </div>
      </Panel>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Pricing</SectionHeading>
        <p className="text-micro text-zinc-400">
          Enter prices in Rupees (₹).
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Price (₹)"
            name="price"
            type="number"
            step="0.01"
            min="1"
            required
            placeholder="1899"
          />
          <Input
            label="Compare-at (₹)"
            name="compareAt"
            type="number"
            step="0.01"
            placeholder="Optional e.g. 2499"
          />
        </div>
      </Panel>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Initial Stock by Size</SectionHeading>
        <p className="text-micro text-zinc-400">
          Specify initial inventory quantity for each size variant.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
            <Input
              key={size}
              label={`Size ${size}`}
              name={`stock_${size}`}
              type="number"
              min="0"
              step="1"
              defaultValue="10"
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
            defaultChecked={true}
            className="h-4 w-4 accent-red-500"
          />
          Show this product on the storefront immediately
        </label>
      </Panel>

      {state?.error && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending} icon={Plus} size="lg">
        {pending ? 'Creating Product…' : 'Create Product'}
      </Button>
    </form>
  );
}
