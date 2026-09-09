'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Power, Trash2, Save } from 'lucide-react';

import { updateCoupon, toggleCoupon, deleteCoupon } from '@/app/admin/coupons/actions';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import CouponFields from '@/components/admin/CouponFields';

/**
 * Per-row coupon actions: edit, enable/disable, delete.
 *
 * The forms are siblings rather than nested, and the buttons reach them through
 * the `form` attribute -- a form inside a form is invalid HTML and the browser
 * silently reparents it, which makes the wrong button submit the wrong thing.
 *
 * Ids are namespaced by code because several of these render on one page.
 */
export default function CouponRowActions({ coupon }) {
  const router = useRouter();

  const [editState, editAction, editing] = useActionState(updateCoupon, null);
  const [toggleState, toggleAction, toggling] = useActionState(toggleCoupon, null);
  const [deleteState, deleteAction, deleting] = useActionState(deleteCoupon, null);

  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const toggleFormId = `coupon-toggle-${coupon.code}`;
  const deleteFormId = `coupon-delete-${coupon.code}`;

  useEffect(() => {
    if (editState?.ok) {
      setEditOpen(false);
      router.refresh();
    }
  }, [editState, router]);

  useEffect(() => {
    if (deleteState?.deleted) {
      setConfirmOpen(false);
      router.refresh();
    }
    // A delete refused because the coupon has order history is not a dead end:
    // close the dialog so the inline message pointing at Disable is readable.
    if (deleteState?.suggestDisable) setConfirmOpen(false);
  }, [deleteState, router]);

  useEffect(() => {
    if (toggleState?.ok) router.refresh();
  }, [toggleState, router]);

  const busy = editing || toggling || deleting;
  const error = editState?.error || toggleState?.error || deleteState?.error;

  return (
    <>
      <form id={toggleFormId} action={toggleAction}>
        <input type="hidden" name="code" value={coupon.code} />
        <input type="hidden" name="active" value={String(!coupon.active)} />
      </form>
      <form id={deleteFormId} action={deleteAction}>
        <input type="hidden" name="code" value={coupon.code} />
      </form>

      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          disabled={busy}
          aria-label={`Edit ${coupon.code}`}
          title="Edit"
          className="focus-ring rounded-lg p-2 text-zinc-400 transition hover:text-white disabled:opacity-40 motion-reduce:transition-none"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="submit"
          form={toggleFormId}
          disabled={busy}
          aria-label={`${coupon.active ? 'Disable' : 'Enable'} ${coupon.code}`}
          title={coupon.active ? 'Disable' : 'Enable'}
          className="focus-ring rounded-lg p-2 text-zinc-400 transition hover:text-white disabled:opacity-40 motion-reduce:transition-none"
        >
          <Power className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={busy}
          aria-label={`Delete ${coupon.code}`}
          title="Delete"
          className="focus-ring rounded-lg p-2 text-zinc-400 transition hover:text-red-400 disabled:opacity-40 motion-reduce:transition-none"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-1 text-right text-micro text-red-400">
          {error}
        </p>
      )}

      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title={`Edit ${coupon.code}`}>
        <form action={editAction} className="space-y-4">
          <CouponFields coupon={coupon} />

          {editState?.error && (
            <p role="alert" className="text-micro text-red-400">
              {editState.error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Save} disabled={editing}>
              {editing ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`Delete ${coupon.code}?`}
      >
        <div className="space-y-5">
          <p className="text-xs text-zinc-300">
            This removes the coupon permanently. If it has been used on any order, the delete will
            be refused — disable it instead.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={deleteFormId}
              variant="danger"
              icon={Trash2}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
