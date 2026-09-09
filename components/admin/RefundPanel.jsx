'use client';

import { useActionState, useEffect, useState } from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';

import { refundOrder } from '@/app/admin/orders/[merchantOrderId]/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import Price from '@/components/ui/Price';
import SectionHeading from '@/components/ui/SectionHeading';

/**
 * Refunds for one order.
 *
 * The confirmation dialog is not ceremony: a refund moves real money out and,
 * unlike almost everything else in this panel, cannot be undone from here.
 *
 * `summary` is computed server-side (lib/refunds.js) so the amounts shown are
 * the same ones the database will check. The form still submits a blank amount
 * for "refund the rest", which keeps the common case to one click and avoids an
 * admin retyping a figure this component already knows.
 */
function stateVariant(state) {
  if (state === 'COMPLETED') return 'accent';
  if (state === 'FAILED') return 'sale';
  return 'neutral';
}

export default function RefundPanel({ merchantOrderId, summary }) {
  const [state, formAction, pending] = useActionState(refundOrder, null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [amount, setAmount] = useState('');

  const rupees = (paise) => (Number(paise) / 100).toFixed(2);
  const { refunds = [], refundedPaise, pendingPaise, remainingPaise, refundable, reason } = summary;

  // Close the dialog once the action has answered, so the result is read
  // against the page rather than behind the overlay. In an effect, not during
  // render: setting state while rendering re-enters render immediately.
  useEffect(() => {
    if (!pending && (state?.ok || state?.error)) setConfirmOpen(false);
  }, [state, pending]);

  return (
    <div className="space-y-4">
      <SectionHeading>Refunds</SectionHeading>

      <dl className="space-y-1.5 text-xs">
        <div className="flex justify-between">
          <dt className="text-zinc-400">Refunded</dt>
          <dd className="font-semibold text-white">
            <Price paise={refundedPaise} />
          </dd>
        </div>
        {pendingPaise > 0 && (
          <div className="flex justify-between">
            <dt className="text-zinc-400">In progress</dt>
            <dd className="font-semibold text-amber-400">
              <Price paise={pendingPaise} />
            </dd>
          </div>
        )}
        <div className="flex justify-between border-t border-white/5 pt-1.5">
          <dt className="text-zinc-400">Refundable</dt>
          <dd className="font-semibold text-white">
            <Price paise={remainingPaise} />
          </dd>
        </div>
      </dl>

      {refunds.length > 0 && (
        <ul className="space-y-2 border-t border-white/5 pt-3">
          {refunds.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-3 text-micro">
              <div className="min-w-0">
                <span className="font-semibold text-zinc-200">
                  <Price paise={Number(r.amount_paise)} />
                </span>
                {r.reason && <p className="truncate text-zinc-500">{r.reason}</p>}
                {r.actor_email && <p className="truncate text-zinc-600">{r.actor_email}</p>}
              </div>
              <Badge variant={stateVariant(r.state)}>{r.state.toLowerCase()}</Badge>
            </li>
          ))}
        </ul>
      )}

      {state?.error && (
        <p
          role="alert"
          className={[
            'rounded-xl border p-3 text-micro',
            state.pending
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              : 'border-red-500/40 bg-red-500/10 text-red-400',
          ].join(' ')}
        >
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-xl border border-white/10 bg-white/5 p-3 text-micro text-zinc-200">
          {state.message}
        </p>
      )}

      {refundable ? (
        <Button
          type="button"
          variant="danger"
          icon={RotateCcw}
          className="w-full"
          disabled={pending}
          onClick={() => setConfirmOpen(true)}
        >
          Refund
        </Button>
      ) : (
        <p className="text-micro text-zinc-400">{reason}</p>
      )}

      <Modal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="Refund this order?">
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="merchantOrderId" value={merchantOrderId} />

          <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <p className="text-micro text-zinc-300">
              This sends money back through PhonePe and cannot be undone from here. Up to{' '}
              <span className="font-semibold text-white">₹{rupees(remainingPaise)}</span> can be
              refunded.
            </p>
          </div>

          <Input
            label="Amount (₹)"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            max={rupees(remainingPaise)}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={`Leave blank to refund all ₹${rupees(remainingPaise)}`}
          />

          <Input
            label="Reason"
            name="reason"
            maxLength={500}
            placeholder="e.g. Customer returned the item"
          />

          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" icon={RotateCcw} disabled={pending}>
              {pending ? 'Refunding…' : 'Confirm refund'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
