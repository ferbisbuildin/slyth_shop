'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2, EyeOff } from 'lucide-react';

import { updateProduct, archiveProduct, deleteProduct } from '@/app/admin/products/actions';
import Button from '@/components/ui/Button';
import Panel from '@/components/ui/Panel';
import Modal from '@/components/ui/Modal';
import SectionHeading from '@/components/ui/SectionHeading';
import ProductFields from '@/components/admin/ProductFields';
import VariantEditor from '@/components/admin/VariantEditor';

/**
 * Edit an existing product.
 *
 * Structure note: the destructive actions are NOT nested inside the save form.
 * HTML forbids a form inside a form; React renders it anyway and the browser
 * silently reparents the inner one, so the delete button ends up submitting
 * whichever form the parser decided it belonged to. They are siblings here, and
 * the delete/archive buttons submit their own form via the `form` attribute
 * from inside the modal.
 */
export default function ProductForm({ product }) {
  const router = useRouter();

  const [saveState, saveAction, saving] = useActionState(updateProduct, null);
  const [archiveState, archiveAction, archiving] = useActionState(archiveProduct, null);
  const [deleteState, deleteAction, deleting] = useActionState(deleteProduct, null);

  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (deleteState?.deleted) {
      router.push('/admin/products');
      router.refresh();
    }
  }, [deleteState, router]);

  useEffect(() => {
    // A delete refused because the product has order history is not a dead end:
    // close the dialog and let the inline message point at Archive.
    if (deleteState?.suggestArchive) setConfirmOpen(false);
  }, [deleteState]);

  useEffect(() => {
    if (archiveState?.archived) {
      setConfirmOpen(false);
      router.refresh();
    }
  }, [archiveState, router]);

  const busy = saving || archiving || deleting;

  return (
    <div className="space-y-6">
      <form action={saveAction} className="space-y-6">
        <input type="hidden" name="id" value={product.id} />

        <ProductFields product={product} />

        <Panel className="space-y-4 p-6">
          <SectionHeading>Sizes &amp; stock</SectionHeading>
          <p className="text-micro text-zinc-400">
            Renaming a size keeps its stock. A size that has already been ordered cannot be removed —
            set it to 0 and it shows as sold out.
          </p>
          <VariantEditor variants={product.variants ?? []} />
        </Panel>

        {saveState?.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400"
          >
            {saveState.error}
          </p>
        )}
        {saveState?.ok && (
          <p
            role="status"
            className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-zinc-200"
          >
            Saved.
          </p>
        )}

        <Button type="submit" disabled={busy} icon={Save} size="lg">
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </form>

      {/* Sibling forms, not nested. Both are submitted from the modal below. */}
      <form id="archive-product-form" action={archiveAction}>
        <input type="hidden" name="id" value={product.id} />
      </form>
      <form id="delete-product-form" action={deleteAction}>
        <input type="hidden" name="id" value={product.id} />
      </form>

      <Panel className="space-y-4 p-6">
        <SectionHeading>Danger zone</SectionHeading>
        <p className="text-xs text-zinc-400">
          Archiving hides a product from the storefront but keeps it in your order history. Deleting
          is permanent, and is only possible for a product that has never been ordered.
        </p>

        {(archiveState?.error || deleteState?.error) && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400"
          >
            {archiveState?.error || deleteState?.error}
          </p>
        )}
        {archiveState?.archived && (
          <p
            role="status"
            className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-zinc-200"
          >
            Archived. It is no longer visible on the storefront.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          {product.active && (
            <Button
              type="submit"
              form="archive-product-form"
              variant="secondary"
              icon={EyeOff}
              disabled={busy}
            >
              {archiving ? 'Archiving…' : 'Archive'}
            </Button>
          )}
          <Button
            type="button"
            variant="danger"
            icon={Trash2}
            disabled={busy}
            onClick={() => setConfirmOpen(true)}
          >
            Delete permanently
          </Button>
        </div>
      </Panel>

      <Modal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="Delete this product?">
        <div className="space-y-5">
          <p className="text-xs text-zinc-300">
            <span className="font-semibold text-white">{product.name}</span> and all of its sizes will
            be removed permanently. This cannot be undone.
          </p>
          <p className="text-xs text-zinc-400">
            If it has ever been ordered, the delete will be refused and you should archive it instead.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="delete-product-form"
              variant="danger"
              icon={Trash2}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete permanently'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
