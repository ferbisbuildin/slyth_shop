'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';

import { createCoupon } from '@/app/admin/coupons/actions';
import Button from '@/components/ui/Button';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';
import CouponFields from '@/components/admin/CouponFields';

export default function CouponForm() {
  const [state, formAction, pending] = useActionState(createCoupon, null);
  const formRef = useRef(null);

  // Clear the form after a successful create, so the next coupon starts blank
  // rather than inviting an accidental duplicate of the one just made.
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <Panel className="h-fit space-y-4 p-6">
      <SectionHeading>New coupon</SectionHeading>

      <form ref={formRef} action={formAction} className="space-y-4">
        <CouponFields coupon={null} />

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
          {pending ? 'Creating…' : 'Create coupon'}
        </Button>
      </form>
    </Panel>
  );
}
