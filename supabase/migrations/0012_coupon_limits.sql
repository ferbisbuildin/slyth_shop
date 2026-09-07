-- Coupon usage limits and description.
--
-- `expires_at` has existed since 0001 and is honoured at checkout (lib/orders.js
-- and the validate route both check it), but no admin form could ever set it --
-- so in practice every coupon was eternal. That is a UI gap, fixed alongside
-- this migration rather than by it.
--
-- What this migration adds is the limit that could not be expressed at all:
-- a coupon that may only be redeemed a fixed number of times. Without it,
-- "20% off, first 50 customers" is unenforceable, and a code that escapes onto
-- a deals site is unbounded liability.

alter table coupons
  add column if not exists max_redemptions integer
    check (max_redemptions is null or max_redemptions > 0),
  -- Denormalised counter. orders.coupon_code could be counted instead, but that
  -- count is not a number the checkout can lock against cheaply, and the whole
  -- point of a limit is that it holds under concurrency.
  add column if not exists times_redeemed integer not null default 0
    check (times_redeemed >= 0),
  -- Shown to nobody but the admin. A code six months old is otherwise a riddle.
  add column if not exists description text not null default '';

-- Backfill the counter from the orders that already used each coupon, so an
-- existing coupon does not start life looking unused.
--
-- Counts orders that were actually charged or are still in flight. A FAILED or
-- CANCELLED order released its claim on the coupon, so counting it would
-- permanently consume a redemption nobody received.
update coupons c
   set times_redeemed = coalesce((
     select count(*)
       from orders o
      where o.coupon_code = c.code
        and o.status in ('CREATED', 'PENDING_PAYMENT', 'PAID', 'COD_CONFIRMED', 'FULFILLED')
   ), 0);

-- ─── redemption ──────────────────────────────────────────────────────────────
--
-- Claiming a redemption has to be atomic with checking the limit, for the same
-- reason the refund cap does: two customers checking out at once both read
-- "49 used of 50" and both proceed.
--
-- The UPDATE below does both in one statement. Its WHERE clause is the check;
-- if the limit is reached the update matches no row and returns false, and the
-- caller refuses the coupon.

create or replace function redeem_coupon(p_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed integer := 0;
begin
  if p_code is null or p_code = '' then
    return true; -- no coupon is not a failed coupon
  end if;

  update coupons
     set times_redeemed = times_redeemed + 1
   where code = p_code
     and active
     and (expires_at is null or expires_at > now())
     and (max_redemptions is null or times_redeemed < max_redemptions);

  get diagnostics v_claimed = row_count;
  return v_claimed = 1;
end;
$$;

-- Releasing a claim when an order never completes. Floored at zero so a double
-- release cannot drive the counter negative and hand out a free redemption.
create or replace function release_coupon(p_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_released integer := 0;
begin
  if p_code is null or p_code = '' then
    return false;
  end if;

  update coupons
     set times_redeemed = greatest(times_redeemed - 1, 0)
   where code = p_code
     and times_redeemed > 0;

  get diagnostics v_released = row_count;
  return v_released = 1;
end;
$$;

revoke all on function redeem_coupon(text)  from public;
revoke all on function release_coupon(text) from public;
grant execute on function redeem_coupon(text)  to service_role;
grant execute on function release_coupon(text) to service_role;
