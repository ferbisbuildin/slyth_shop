'use client';

import { useActionState } from 'react';
import { Save } from 'lucide-react';

import { saveShipping, saveContent } from '@/app/admin/(dashboard)/settings/actions';
import { CONTENT_FIELDS } from '@/lib/site-content';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';

function Status({ state, ok }) {
  if (state?.error) return <p role="alert" className="text-micro text-red-400">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-micro text-zinc-300">{ok}</p>;
  return null;
}

export default function SiteSettingsForms({ shipping, content }) {
  const [shipState, shipAction, shipPending] = useActionState(saveShipping, null);
  const [textState, textAction, textPending] = useActionState(saveContent, null);

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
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

      <Panel className="space-y-4 p-6">
        <SectionHeading>Site Text</SectionHeading>
        <p className="text-micro text-zinc-500">
          Leave a field empty to restore its default. A blank line starts a new paragraph.
        </p>
        <form action={textAction} className="space-y-4">
          {CONTENT_FIELDS.map(([key, label, , multiline]) =>
            multiline ? (
              <div key={key}>
                <label
                  htmlFor={key}
                  className="mb-1 block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400"
                >
                  {label}
                </label>
                <textarea
                  id={key}
                  name={key}
                  rows={key === 'faqs' ? 12 : 5}
                  defaultValue={content[key]}
                  className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs text-white sm:text-sm"
                />
              </div>
            ) : (
              <Input key={key} label={label} name={key} defaultValue={content[key]} />
            ),
          )}
          <Status state={textState} ok="Site text saved." />
          <Button type="submit" disabled={textPending} icon={Save} className="w-full">
            {textPending ? 'Saving…' : 'Save Site Text'}
          </Button>
        </form>
      </Panel>
    </div>
  );
}
