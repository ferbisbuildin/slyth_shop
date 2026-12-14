'use client';

import { useActionState } from 'react';
import { Check, X } from 'lucide-react';

import { fulfilOrder, cancelOrder } from '@/app/admin/(dashboard)/orders/[merchantOrderId]/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

const FULFILLABLE = ['PAID', 'COD_CONFIRMED'];
const CANCELLABLE = ['CREATED', 'PENDING_PAYMENT', 'PAID', 'COD_CONFIRMED'];

// Common courier tracking pages; the admin can still paste any link.
const COURIER_LINKS = {
  'India Post': 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx',
  DTDC: 'https://www.dtdc.in/tracking.asp',
  Delhivery: 'https://www.delhivery.com/track/package/',
  'Blue Dart': 'https://www.bluedart.com/tracking',
};

export default function OrderActions({ merchantOrderId, status, tracking = {} }) {
  const [fulfilState, fulfilAction, fulfilPending] = useActionState(fulfilOrder, null);
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelOrder, null);

  const canFulfil = FULFILLABLE.includes(status) || status === 'FULFILLED';
  const shipped = status === 'FULFILLED';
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
            label="Courier"
            name="courier"
            required
            list="courier-options"
            defaultValue={tracking.courier}
            placeholder="e.g. India Post"
            onChange={(e) => {
              const link = COURIER_LINKS[e.target.value];
              const urlField = e.target.form?.elements.trackingUrl;
              if (link && urlField && !urlField.value) urlField.value = link;
            }}
          />
          <datalist id="courier-options">
            {Object.keys(COURIER_LINKS).map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Input
            label="Tracking Number"
            name="tracking"
            required
            defaultValue={tracking.number}
            placeholder="e.g. EE123456789IN"
          />
          <Input
            label="Tracking Link (optional)"
            name="trackingUrl"
            type="url"
            defaultValue={tracking.url}
            placeholder="https://..."
          />
          {fulfilState?.error && (
            <p role="alert" className="text-micro text-red-400">
              {fulfilState.error}
            </p>
          )}
          {fulfilState?.ok && (
            <p role="status" className="text-micro text-zinc-300">
              Saved.
            </p>
          )}
          <Button type="submit" disabled={fulfilPending} icon={Check} className="w-full">
            {fulfilPending ? 'Saving…' : shipped ? 'Update Tracking' : 'Mark Shipped'}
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
