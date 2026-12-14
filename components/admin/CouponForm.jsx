'use client';

import { useActionState, useState } from 'react';
import { Plus } from 'lucide-react';

import { createCoupon } from '@/app/admin/(dashboard)/coupons/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';

export default function CouponForm() {
  const [state, formAction, pending] = useActionState(createCoupon, null);
  const [type, setType] = useState('PERCENT');

  return (
    <Panel className="h-fit space-y-4 p-6">
      <SectionHeading>New Coupon</SectionHeading>

      <form action={formAction} className="space-y-4">
        <Input label="Code" name="code" required placeholder="SLYTH10" className="uppercase" />

        <div>
          <label
            htmlFor="type"
            className="mb-1 block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400"
          >
            Type
          </label>
          <select
            id="type"
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs text-white sm:text-sm"
          >
            <option value="PERCENT" className="bg-zinc-950">Percentage off</option>
            <option value="FIXED" className="bg-zinc-950">Fixed amount off</option>
          </select>
        </div>

        <Input
          label={type === 'PERCENT' ? 'Percent off (1–100)' : 'Amount off (₹)'}
          name="value"
          type="number"
          min={type === 'PERCENT' ? '1' : '0.01'}
          max={type === 'PERCENT' ? '100' : undefined}
          step={type === 'PERCENT' ? '1' : '0.01'}
          required
        />

        <Input
          label="Minimum order (₹)"
          name="minOrder"
          type="number"
          min="0"
          step="0.01"
          placeholder="0"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Total uses" name="maxUses" type="number" min="1" step="1" placeholder="Unlimited" />
          <Input label="Uses per customer" name="maxUsesPerEmail" type="number" min="1" step="1" placeholder="Unlimited" />
        </div>

        <Input label="Expires (optional)" name="expiresAt" type="datetime-local" />

        {state?.error && (
          <p role="alert" className="text-micro text-red-400">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="text-micro text-zinc-300">
            Coupon created.
          </p>
        )}

        <Button type="submit" disabled={pending} icon={Plus} className="w-full">
          {pending ? 'Creating…' : 'Create Coupon'}
        </Button>
      </form>
    </Panel>
  );
}
