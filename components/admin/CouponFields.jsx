'use client';

import { useState } from 'react';

import Input from '@/components/ui/Input';

/**
 * Coupon fields, shared by the create form and the edit dialog.
 *
 * `type` is the one controlled input here: the label and constraints of the
 * value field depend on it, because a PERCENT coupon takes a whole percent and
 * a FIXED one takes rupees.
 */
export default function CouponFields({ coupon = null }) {
  const [type, setType] = useState(coupon?.type ?? 'PERCENT');
  const isNew = coupon == null;

  const rupees = (paise) => (paise == null ? '' : (Number(paise) / 100).toString());

  // <input type="datetime-local"> wants `YYYY-MM-DDTHH:mm` in LOCAL time, with
  // no zone and no seconds. toISOString() is UTC and would shift the displayed
  // moment by the offset, so the parts are read locally and padded by hand.
  const localDateTime = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return (
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
      `T${pad(d.getHours())}:${pad(d.getMinutes())}`
    );
  };

  return (
    <>
      <Input
        label="Code"
        name="code"
        required
        placeholder="SLYTH10"
        defaultValue={coupon?.code ?? ''}
        // The code is the primary key and orders reference it, so it cannot
        // change once the coupon exists.
        readOnly={!isNew}
        className={isNew ? '' : 'opacity-60'}
      />
      {!isNew && (
        <p className="text-micro text-zinc-500">
          The code cannot be changed — orders reference it.
        </p>
      )}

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
          <option value="PERCENT" className="bg-zinc-950">
            Percentage off
          </option>
          <option value="FIXED" className="bg-zinc-950">
            Fixed amount off
          </option>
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
        defaultValue={
          coupon ? (coupon.type === 'PERCENT' ? String(coupon.value) : rupees(coupon.value)) : ''
        }
      />

      <Input
        label="Minimum order (₹)"
        name="minOrder"
        type="number"
        min="0"
        step="0.01"
        placeholder="0"
        defaultValue={rupees(coupon?.min_order_paise)}
      />

      <Input
        label="Expires"
        name="expiresAt"
        type="datetime-local"
        defaultValue={localDateTime(coupon?.expires_at)}
      />
      <p className="text-micro text-zinc-500">Leave blank for a coupon that never expires.</p>

      <Input
        label="Usage limit"
        name="maxRedemptions"
        type="number"
        min="1"
        step="1"
        placeholder="Unlimited"
        defaultValue={coupon?.max_redemptions ?? ''}
      />
      {coupon && (
        <p className="text-micro text-zinc-500">
          Used {coupon.times_redeemed ?? 0} time
          {Number(coupon.times_redeemed ?? 0) === 1 ? '' : 's'} so far.
        </p>
      )}

      <Input
        label="Note"
        name="description"
        maxLength={200}
        placeholder="e.g. Diwali campaign, Instagram"
        defaultValue={coupon?.description ?? ''}
      />

      {!isNew && (
        <label className="flex cursor-pointer items-center gap-3 text-xs text-zinc-300">
          <input
            type="checkbox"
            name="active"
            defaultChecked={coupon.active}
            className="h-4 w-4 accent-red-500"
          />
          Active
        </label>
      )}
    </>
  );
}
