-- Actually enforce the coupon usage limit.
--
-- 0012 added max_redemptions, times_redeemed and the redeem_coupon function --
-- but nothing ever called it. The counter therefore never moved, and the limit
-- was decorative: the check in lib/orders.js reads the counter without a lock,
-- so two customers checking out at the same moment both see "49 of 50 used" and
-- both succeed. The 50th coupon is issued twice.
--
-- The fix is the same shape as the stock decrement already in create_order:
-- claim the redemption inside the same transaction that writes the order, with
-- the limit expressed as a WHERE clause so a losing racer updates zero rows and
-- the whole function rolls back.

create or replace function create_order(
  p_merchant_order_id text,
  p_email             text,
  p_phone             text,
  p_payment_method    payment_method,
  p_subtotal_paise    bigint,
  p_discount_paise    bigint,
  p_shipping_paise    bigint,
  p_total_paise       bigint,
  p_coupon_code       text,
  p_shipping_address  jsonb,
  p_order_note        text,
  p_gift_wrap         boolean,
  p_items             jsonb,
  p_user_id           uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_item     jsonb;
  v_updated  integer;
begin
  -- Claim the coupon FIRST, before any stock moves.
  --
  -- The WHERE clause is the check: active, unexpired, and under its limit. A
  -- customer who loses the race updates zero rows and the exception below rolls
  -- back the entire function -- no order, no items, no stock decrements, no
  -- redemption. Doing this before the inserts keeps the failure cheap.
  if p_coupon_code is not null and p_coupon_code <> '' then
    update coupons
       set times_redeemed = times_redeemed + 1
     where code = p_coupon_code
       and active
       and (expires_at is null or expires_at > now())
       and (max_redemptions is null or times_redeemed < max_redemptions);

    get diagnostics v_updated = row_count;
    if v_updated = 0 then
      raise exception 'coupon % is no longer available', p_coupon_code
        using errcode = 'check_violation';
    end if;
  end if;

  insert into orders (
    merchant_order_id, user_id, email, phone, payment_method,
    subtotal_paise, discount_paise, shipping_paise, total_paise,
    coupon_code, shipping_address, order_note, gift_wrap, status
  ) values (
    p_merchant_order_id, p_user_id, p_email, p_phone, p_payment_method,
    p_subtotal_paise, p_discount_paise, p_shipping_paise, p_total_paise,
    p_coupon_code, p_shipping_address, p_order_note, p_gift_wrap, 'CREATED'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    insert into order_items (
      order_id, product_id, variant_id,
      name_snapshot, size_snapshot, color_snapshot, image_url_snapshot,
      price_paise_snapshot, qty
    ) values (
      v_order_id,
      (v_item->>'product_id')::uuid,
      (v_item->>'variant_id')::uuid,
      v_item->>'name_snapshot',
      v_item->>'size_snapshot',
      v_item->>'color_snapshot',
      v_item->>'image_url_snapshot',
      (v_item->>'price_paise_snapshot')::bigint,
      (v_item->>'qty')::integer
    );

    -- Guarded decrement. The WHERE clause makes overselling impossible under
    -- concurrency: two orders racing for the last unit cannot both succeed,
    -- because the second sees stock_qty below its qty and updates zero rows.
    update variants
       set stock_qty = stock_qty - (v_item->>'qty')::integer
     where id = (v_item->>'variant_id')::uuid
       and stock_qty >= (v_item->>'qty')::integer;

    get diagnostics v_updated = row_count;
    if v_updated = 0 then
      -- Rolls back the whole function: no order, no items, no decrements, and
      -- the coupon claim above is undone with it.
      raise exception 'insufficient stock for variant %', v_item->>'variant_id'
        using errcode = 'check_violation';
    end if;
  end loop;

  return jsonb_build_object('order_id', v_order_id);
end;
$$;

revoke all on function create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb, uuid) from public;
grant execute on function create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb, uuid) to service_role;

-- ─── releasing the claim ─────────────────────────────────────────────────────
--
-- A redemption is claimed when the order is created, which is before payment.
-- An order that then fails, expires or is cancelled must give the redemption
-- back, exactly as it gives its stock back -- otherwise every abandoned
-- checkout permanently consumes one use of the coupon.
--
-- Folded into the existing restock functions so the release happens on the same
-- guarded path as the restock, and inherits its idempotency: restock_order and
-- cancel_order both claim their work with a WHERE clause, so a redelivered
-- webhook releases nothing a second time.

create or replace function restock_order(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed integer := 0;
  v_coupon  text;
begin
  update orders
     set restocked_at = now()
   where id = p_order_id
     and restocked_at is null
  returning coupon_code into v_coupon;

  get diagnostics v_claimed = row_count;
  if v_claimed = 0 then
    return false;
  end if;

  update variants v
     set stock_qty = v.stock_qty + oi.qty
    from order_items oi
   where oi.order_id = p_order_id
     and oi.variant_id is not null
     and oi.variant_id = v.id;

  -- Give the coupon use back. Floored at zero so a bad state cannot drive the
  -- counter negative and hand out a free redemption.
  if v_coupon is not null and v_coupon <> '' then
    update coupons
       set times_redeemed = greatest(times_redeemed - 1, 0)
     where code = v_coupon
       and times_redeemed > 0;
  end if;

  return true;
end;
$$;

revoke all on function restock_order(uuid) from public;
grant execute on function restock_order(uuid) to service_role;

-- cancel_order restocks through its own loop rather than calling restock_order,
-- so it needs the same coupon release.
--
-- It also gains the `restocked_at` claim, which it never had. Without it, an
-- order whose payment failed (restocked by restock_order, still PENDING_PAYMENT
-- until the status moves) and is then cancelled by an admin has its stock
-- returned TWICE -- inventory invented from nothing. The claim is the same one
-- restock_order uses, so whichever path runs first does the work and the second
-- adds nothing.

create or replace function cancel_order(
  p_merchant_order_id text,
  p_expected_statuses  order_status[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_status   order_status;
  v_coupon   text;
  v_claimed  integer := 0;
  v_item     record;
begin
  -- Lock the row so a concurrent cancel cannot double-restock.
  select id, status, coupon_code into v_order_id, v_status, v_coupon
    from orders
   where merchant_order_id = p_merchant_order_id
   for update;

  if v_order_id is null then
    raise exception 'order not found: %', p_merchant_order_id
      using errcode = 'no_data_found';
  end if;

  if not (v_status = any(p_expected_statuses)) then
    raise exception 'cannot cancel an order in state %', v_status
      using errcode = 'check_violation';
  end if;

  -- Claim the restock. If a failed payment already returned this order's stock,
  -- restocked_at is set and this updates zero rows -- the cancel still proceeds,
  -- it just does not hand back the same units twice.
  update orders
     set restocked_at = now()
   where id = v_order_id
     and restocked_at is null;

  get diagnostics v_claimed = row_count;

  if v_claimed = 1 then
    for v_item in
      select variant_id, qty from order_items
       where order_id = v_order_id and variant_id is not null
    loop
      update variants
         set stock_qty = stock_qty + v_item.qty
       where id = v_item.variant_id;
    end loop;

    if v_coupon is not null and v_coupon <> '' then
      update coupons
         set times_redeemed = greatest(times_redeemed - 1, 0)
       where code = v_coupon
         and times_redeemed > 0;
    end if;
  end if;

  update orders set status = 'CANCELLED' where id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'previous_status', v_status,
    'restocked', v_claimed = 1
  );
end;
$$;

revoke all on function cancel_order(text, order_status[]) from public;
grant execute on function cancel_order(text, order_status[]) to service_role;
