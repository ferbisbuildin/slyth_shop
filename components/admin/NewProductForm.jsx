'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';

import { createProduct } from '@/app/admin/products/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';
import ProductFields from '@/components/admin/ProductFields';

/**
 * Create a product.
 *
 * Sizes are fixed to the standard run here and fully editable straight after,
 * on the edit screen: asking someone to design a size matrix before the product
 * exists is friction for the rare case at the cost of the common one.
 *
 * The field names must match DEFAULT_SIZES in lib/product-input.js -- the
 * server reads `stock_<SIZE>` for exactly those labels.
 */
const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

export default function NewProductForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createProduct, null);

  useEffect(() => {
    if (state?.ok && state.productId) {
      router.push(`/admin/products/${state.productId}`);
      router.refresh();
    }
  }, [state, router]);

  return (
    <form action={formAction} className="max-w-4xl space-y-6">
      <ProductFields product={null} />

      <Panel className="space-y-4 p-6">
        <SectionHeading>Opening stock</SectionHeading>
        <p className="text-micro text-zinc-400">
          The standard size run. You can rename, add or remove sizes once the product is created.
        </p>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {DEFAULT_SIZES.map((size) => (
            <Input
              key={size}
              label={size}
              name={`stock_${size}`}
              type="number"
              min="0"
              step="1"
              defaultValue="0"
            />
          ))}
        </div>
      </Panel>

      {state?.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400"
        >
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending} icon={Plus} size="lg">
        {pending ? 'Creating…' : 'Create product'}
      </Button>
    </form>
  );
}
