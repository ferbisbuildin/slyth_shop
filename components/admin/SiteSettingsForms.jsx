'use client';

import { useActionState } from 'react';
import { Save } from 'lucide-react';

import { saveShipping } from '@/app/admin/(dashboard)/settings/actions';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';

function Status({ state, ok }) {
  if (state?.error) return <p role="alert" className="text-micro text-red-400">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-micro text-zinc-300">{ok}</p>;
  return null;
}

export default function SiteSettingsForms({ shipping }) {
  const [shipState, shipAction, shipPending] = useActionState(saveShipping, null);

  return (
    <div className="max-w-md">
      <Panel className="h-fit space-y-4 p-6">
        <SectionHeading>Shipping</SectionHeading>
        <form action={shipAction} className="space-y-4">
          <Input
            label="Free shipping over (₹)"
            name="threshold"
            type="number"
            min="0"
            step="0.01"
            defaultValue={shipping.thresholdPaise / 100}
            required
          />
          <Input
            label="Shipping fee below that (₹)"
            name="fee"
            type="number"
            min="0"
            step="0.01"
            defaultValue={shipping.feePaise / 100}
            required
          />
          <p className="text-micro text-zinc-500">
            Applies to checkout totals, the cart, product pages and the top banner.
          </p>
          <Status state={shipState} ok="Shipping settings saved." />
          <Button type="submit" disabled={shipPending} icon={Save} className="w-full">
            {shipPending ? 'Saving…' : 'Save Shipping'}
          </Button>
        </form>
      </Panel>

    </div>
  );
}
