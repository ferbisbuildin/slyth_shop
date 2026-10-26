'use client';

import { useActionState } from 'react';
import { Check, X } from 'lucide-react';

import { fulfilOrder, cancelOrder } from '@/app/admin/(dashboard)/orders/[merchantOrderId]/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

const FULFILLABLE = ['PAID', 'COD_CONFIRMED'];
const CANCELLABLE = ['CREATED', 'PENDING_PAYMENT', 'PAID', 'COD_CONFIRMED'];

export default function OrderActions({ merchantOrderId, status }) {
  const [fulfilState, fulfilAction, fulfilPending] = useActionState(fulfilOrder, null);
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelOrder, null);

  const canFulfil = FULFILLABLE.includes(status);
  const canCancel = CANCELLABLE.includes(status);

  if (!canFulfil && !canCancel) {
    return (
      <p className="text-xs text-zinc-400">
        No actions available for an order that is {status.replace('_', ' ').toLowerCase()}.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {canFulfil && (
        <form action={fulfilAction} className="space-y-3">
          <input type="hidden" name="merchantOrderId" value={merchantOrderId} />
          <Input
            label="Tracking Number"
            name="tracking"
            required
            placeholder="e.g. DELHIVERY-123456"
            error={fulfilState?.error}
          />
          <Button type="submit" disabled={fulfilPending} icon={Check} className="w-full">
            {fulfilPending ? 'Marking…' : 'Mark Fulfilled'}
          </Button>
        </form>
      )}

      {canCancel && (
        <form action={cancelAction} className="space-y-2 border-t border-white/5 pt-5">
          <input type="hidden" name="merchantOrderId" value={merchantOrderId} />
          <p className="text-micro text-zinc-400">
            Cancelling returns every item to stock. This cannot be undone.
          </p>
          {cancelState?.error && (
            <p role="alert" className="text-micro text-red-400">
              {cancelState.error}
            </p>
          )}
          <Button
            type="submit"
            variant="danger"
            disabled={cancelPending}
            icon={X}
            className="w-full"
          >
            {cancelPending ? 'Cancelling…' : 'Cancel & Restock'}
          </Button>
        </form>
      )}
    </div>
  );
}
