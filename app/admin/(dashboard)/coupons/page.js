import { requireAdmin } from '@/lib/admin';
import { listCoupons } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import CouponForm from '@/components/admin/CouponForm';
import { createServiceClient } from '@/lib/supabase/server';
import { toggleCoupon } from './actions';

// Plain form action: the result shape is only for useActionState callers.
async function toggleCouponAction(formData) {
  'use server';
  await toggleCoupon(null, formData);
}

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdmin();
  const coupons = await listCoupons();

  // Redemptions per code (completed or in-flight orders only).
  const { data: used } = await createServiceClient()
    .from('orders')
    .select('coupon_code')
    .not('coupon_code', 'is', null)
    .not('status', 'in', '(FAILED,EXPIRED,CANCELLED)');
  const usage = {};
  for (const o of used ?? []) usage[o.coupon_code] = (usage[o.coupon_code] ?? 0) + 1;

  return (
    <div className="space-y-6">
      <div>
        <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
          {coupons.length} coupons
        </span>
        <PageTitle as="h1">Coupons</PageTitle>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                  <th className="px-5 py-3 font-semibold">Code</th>
                  <th className="px-5 py-3 font-semibold">Discount</th>
                  <th className="px-5 py-3 font-semibold">Min order</th>
                  <th className="px-5 py-3 font-semibold">Used</th>
                  <th className="px-5 py-3 font-semibold">Expires</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.code} className="border-b border-white/5">
                    <td className="px-5 py-3 font-mono font-bold text-white">{c.code}</td>
                    <td className="px-5 py-3 text-zinc-300">
                      {c.type === 'PERCENT' ? (
                        `${c.value}% off`
                      ) : (
                        <>
                          <Price paise={Number(c.value)} /> off
                        </>
                      )}
                    </td>
                    <td className="px-5 py-3 text-zinc-400">
                      {Number(c.min_order_paise) > 0 ? <Price paise={Number(c.min_order_paise)} /> : '—'}
                    </td>
                    <td className="px-5 py-3 text-zinc-400">
                      {usage[c.code] ?? 0}
                      {c.max_uses ? ` / ${c.max_uses}` : ''}
                      {c.max_uses_per_email ? <span className="block text-micro text-zinc-500">{c.max_uses_per_email} per customer</span> : null}
                    </td>
                    <td className="px-5 py-3 text-zinc-400">
                      {c.expires_at ? new Date(c.expires_at).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <form action={toggleCouponAction} className="flex items-center gap-2">
                        <input type="hidden" name="code" value={c.code} />
                        <input type="hidden" name="active" value={String(!c.active)} />
                        <Badge variant={c.active ? 'accent' : 'neutral'}>
                          {c.active ? 'Active' : 'Disabled'}
                        </Badge>
                        <button type="submit" className="text-micro font-semibold uppercase tracking-wider text-zinc-400 hover:text-white">
                          {c.active ? 'Disable' : 'Enable'}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <CouponForm />
      </div>
    </div>
  );
}
