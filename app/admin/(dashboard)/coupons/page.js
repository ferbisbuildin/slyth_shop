import { requireAdmin } from '@/lib/admin';
import { listCoupons } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import CouponForm from '@/components/admin/CouponForm';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdmin();
  const coupons = await listCoupons();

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
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                  <th className="px-5 py-3 font-semibold">Code</th>
                  <th className="px-5 py-3 font-semibold">Discount</th>
                  <th className="px-5 py-3 font-semibold">Min order</th>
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
                    <td className="px-5 py-3">
                      <Badge variant={c.active ? 'accent' : 'neutral'}>
                        {c.active ? 'Active' : 'Disabled'}
                      </Badge>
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
