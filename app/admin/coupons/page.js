import { requireAdmin } from '@/lib/admin';
import { listCoupons } from '@/lib/admin-data';
import { couponStatus } from '@/lib/coupon-input';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import CouponForm from '@/components/admin/CouponForm';
import CouponRowActions from '@/components/admin/CouponRowActions';

export const dynamic = 'force-dynamic';

/** Rendered on the server, so "Expired" is decided by the server's clock. */
function statusBadge(coupon) {
  const { usable, reason } = couponStatus(coupon);
  if (usable) return { variant: 'accent', label: 'Active' };
  return { variant: reason === 'Disabled' ? 'neutral' : 'sale', label: reason };
}

function formatDate(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default async function AdminCouponsPage() {
  await requireAdmin();
  const coupons = await listCoupons();

  return (
    <div className="space-y-6">
      <div>
        <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
          {coupons.length} {coupons.length === 1 ? 'coupon' : 'coupons'}
        </span>
        <PageTitle as="h1">Coupons</PageTitle>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {coupons.length === 0 ? (
          <Panel className="p-12 text-center">
            <p className="text-sm font-semibold text-zinc-200">No coupons yet.</p>
            <p className="mt-2 text-xs text-zinc-400">
              Create one on the right and it works at checkout immediately.
            </p>
          </Panel>
        ) : (
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                    <th scope="col" className="px-5 py-3 font-semibold">Code</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Discount</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Min order</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Used</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Expires</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => {
                    const badge = statusBadge(c);
                    const expires = formatDate(c.expires_at);
                    return (
                      <tr key={c.code} className="border-b border-white/5 align-top">
                        <td className="px-5 py-3">
                          <span className="font-mono font-bold text-white">{c.code}</span>
                          {c.description && (
                            <p className="mt-0.5 max-w-[16rem] truncate text-micro text-zinc-500">
                              {c.description}
                            </p>
                          )}
                        </td>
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
                          {Number(c.min_order_paise) > 0 ? (
                            <Price paise={Number(c.min_order_paise)} />
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-5 py-3 text-zinc-400">
                          {c.times_redeemed ?? 0}
                          {c.max_redemptions != null && (
                            <span className="text-zinc-600"> / {c.max_redemptions}</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-zinc-400">{expires ?? '—'}</td>
                        <td className="px-5 py-3">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </td>
                        <td className="px-5 py-3">
                          <CouponRowActions coupon={c} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        <CouponForm />
      </div>
    </div>
  );
}
