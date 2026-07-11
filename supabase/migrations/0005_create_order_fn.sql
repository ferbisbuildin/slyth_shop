-- create_order: write an order, its items, and the stock decrement atomically.
--
-- Doing these as three separate statements from the application would let a
-- crash between them leave stock decremented for an order that was never
-- recorded, or an order with no stock reserved. A single function runs in one
-- implicit transaction, so it is all-or-nothing.
--
-- SECURITY DEFINER so it runs with the function owner's rights: the caller is
-- service_role, which already has full DML, but defining it this way keeps the
-- privilege surface explicit and lets the grant below be the only entry point.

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
  p_items             jsonb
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
    merchant_order_id, email, phone, payment_method,
    subtotal_paise, discount_paise, shipping_paise, total_paise,
    coupon_code, shipping_address, order_note, gift_wrap, status
  ) values (
    p_merchant_order_id, p_email, p_phone, p_payment_method,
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

-- Only the server-side role may create orders. anon and authenticated are not
-- granted execute, so the browser cannot reach this even if it discovered the
-- name.
revoke all on function create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb) from public;
grant execute on function create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb) to service_role;
