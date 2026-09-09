'use client';

import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';
import ImageField from '@/components/admin/ImageField';

/**
 * The product form fields, shared by create and edit.
 *
 * One component rather than two near-identical forms: the previous pair had
 * already drifted -- the create form offered fields the edit form did not, and
 * neither exposed `color`, `best_seller` or `trending` even though the
 * storefront curates its sections from them.
 *
 * Uncontrolled (defaultValue) throughout. These inputs are submitted with the
 * form and read server-side from FormData; holding them in React state would
 * add re-renders and a second source of truth for no gain.
 */

function Checkbox({ name, defaultChecked, children }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-xs text-zinc-300">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 h-4 w-4 accent-red-500"
      />
      <span>{children}</span>
    </label>
  );
}

export default function ProductFields({ product = null }) {
  // Rupees in, paise stored. Never render a paise figure into an input: an
  // admin reading "189900" and treating it as rupees is the hundredfold error
  // the paise invariant exists to prevent.
  const rupees = (paise) => (paise == null ? '' : (Number(paise) / 100).toString());
  const isNew = product == null;

  return (
    <>
      <Panel className="space-y-4 p-6">
        <SectionHeading>Details</SectionHeading>

        <Input
          label="Name"
          name="name"
          defaultValue={product?.name ?? ''}
          placeholder="e.g. SLYTH Oversized Heavyweight Tee"
          maxLength={200}
          required
        />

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
            rows={4}
            defaultValue={product?.description ?? ''}
            placeholder="Fabric, fit, care instructions."
            className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs text-white placeholder:text-zinc-500 sm:text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Category"
            name="category"
            defaultValue={product?.category ?? ''}
            placeholder="Tees, Hoodies, Accessories"
            required
          />
          <Input
            label="Collection"
            name="collection"
            defaultValue={product?.collection ?? ''}
            placeholder="Drop 01, Riders Club"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Colour"
            name="color"
            defaultValue={product?.color ?? ''}
            placeholder="e.g. Jet Black"
          />
          <Input
            label="Badge"
            name="badge"
            defaultValue={product?.badge ?? ''}
            placeholder="e.g. New Arrival"
          />
        </div>

        <ImageField defaultValue={product?.image_url ?? ''} productId={product?.id ?? null} />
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
            defaultValue={rupees(product?.price_paise)}
            placeholder="1899"
            required
          />
          <Input
            label="Compare-at (₹)"
            name="compareAt"
            type="number"
            step="0.01"
            min="0"
            defaultValue={rupees(product?.compare_at_paise)}
            placeholder="Optional, e.g. 2499"
          />
        </div>
        <p className="text-micro text-zinc-400">
          Compare-at is the struck-through price. Leave it blank if the product is not on sale.
        </p>
      </Panel>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Storefront placement</SectionHeading>

        <Input
          label="Rating (0–5)"
          name="rating"
          type="number"
          step="0.1"
          min="0"
          max="5"
          defaultValue={product ? (product.rating_tenths / 10).toString() : ''}
          placeholder="e.g. 4.5"
          className="sm:max-w-48"
        />

        <div className="space-y-3 pt-1">
          <Checkbox name="bestSeller" defaultChecked={product?.best_seller ?? false}>
            Feature in <span className="text-zinc-100">Best Sellers</span>
          </Checkbox>
          <Checkbox name="trending" defaultChecked={product?.trending ?? false}>
            Feature in <span className="text-zinc-100">Trending</span>
          </Checkbox>
          <Checkbox name="active" defaultChecked={product?.active ?? isNew}>
            Show this product on the storefront
            {isNew && <span className="text-zinc-500"> — uncheck to save it as a hidden draft</span>}
          </Checkbox>
        </div>
      </Panel>
    </>
  );
}
