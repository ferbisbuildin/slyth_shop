-- Two gaps that only appear once real payments run.
--
--   1. restock_order: stock is decremented when an order is CREATED, before the
--      customer has paid. A failed or expired PhonePe payment left that stock
--      reserved forever, so abandoned checkouts silently ate inventory nobody
--      bought.
--
--   2. orders.user_id was never set. The column exists and
--      "users read their own orders" (migration 0002) scopes on it, but
--      create_order never wrote it -- so every order was a guest order and the
--      account page could never show an order history. The RLS policy was
--      correct and permanently matched nothing.

-- ─── restock_order ───────────────────────────────────────────────────────────
-- Idempotent by construction. `restocked_at` is set in the same statement that
-- returns the stock, so a webhook redelivery, a status poll and an admin action
-- can all call this and only the first one moves inventory.

alter table orders
  add column if not exists restocked_at timestamptz;

create or replace function restock_order(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  -- integer, not boolean: GET DIAGNOSTICS ... = ROW_COUNT yields a bigint, and
  -- PostgreSQL has no bigint -> boolean cast. Declaring this boolean raises
  -- "cannot cast type bigint to boolean" on every call, which would make the
  -- restock silently dead -- lib/payments.js logs and swallows the error, so
  -- every failed checkout would burn its stock forever.
  v_claimed integer := 0;
begin
  -- Claim the restock. A second concurrent caller finds restocked_at already
  -- set and updates zero rows, so it returns false and adds nothing.
  update orders
     set restocked_at = now()
   where id = p_order_id
     and restocked_at is null;

  get diagnostics v_claimed = row_count;
  if v_claimed = 0 then
    return false;
  end if;

  -- `variant_id is not null` because order_items.variant_id is ON DELETE SET
  -- NULL: a line whose variant was deleted joins nothing, and without the
  -- guard it would be silently skipped. Matches cancel_order in 0007.
  update variants v
     set stock_qty = v.stock_qty + oi.qty
    from order_items oi
   where oi.order_id = p_order_id
     and oi.variant_id is not null
     and oi.variant_id = v.id;

  return true;
end;
$$;

revoke all on function restock_order(uuid) from public;
grant execute on function restock_order(uuid) to service_role;

-- ─── create_order: accept the buyer's user id ────────────────────────────────
-- Added as a trailing parameter with a default so the existing 13-argument
-- signature keeps working; the old function is dropped below to avoid leaving
-- an overload that silently writes null.

drop function if exists create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb);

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
      -- Rolls back the whole function: no order, no items, no decrements.
      raise exception 'insufficient stock for variant %', v_item->>'variant_id'
        using errcode = 'check_violation';
    end if;
  end loop;

  return jsonb_build_object('order_id', v_order_id);
end;
$$;

revoke all on function create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb, uuid) from public;
grant execute on function create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb, uuid) to service_role;

-- ─── expiry sweep ────────────────────────────────────────────────────────────
-- A customer who opens the PhonePe page and closes the tab leaves an order in
-- PENDING_PAYMENT with its stock held. PhonePe expires the payment after
-- expireAfter seconds (15 minutes); this releases the stock for orders that
-- never reached a terminal state. Call it from the existing keep-alive cron.

create or replace function expire_stale_orders(p_older_than interval default '30 minutes')
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_count integer := 0;
begin
  for v_order in
    select id
      from orders
     where status in ('CREATED', 'PENDING_PAYMENT')
       and payment_method = 'PHONEPE'
       and created_at < now() - p_older_than
  loop
    update orders set status = 'EXPIRED' where id = v_order.id;
    perform restock_order(v_order.id);
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function expire_stale_orders(interval) from public;
grant execute on function expire_stale_orders(interval) to service_role;
