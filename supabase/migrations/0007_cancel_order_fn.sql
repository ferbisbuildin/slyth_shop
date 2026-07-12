-- cancel_order: move an order to CANCELLED and return its stock, atomically.
--
-- The mirror of create_order's guarded decrement. Cancelling without restocking
-- silently destroys inventory: the units are neither sold nor sellable.
--
-- Guarded on the current status so a cancel cannot be applied twice. Calling it
-- on an already-cancelled order updates zero rows and raises, rather than
-- restocking the same units a second time and inventing stock from nothing.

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
  v_item     record;
begin
  -- Lock the row so a concurrent cancel cannot double-restock.
  select id, status into v_order_id, v_status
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

  -- Return every line's units to its variant.
  for v_item in
    select variant_id, qty from order_items
     where order_id = v_order_id and variant_id is not null
  loop
    update variants
       set stock_qty = stock_qty + v_item.qty
     where id = v_item.variant_id;
  end loop;

  update orders set status = 'CANCELLED' where id = v_order_id;

  return jsonb_build_object('order_id', v_order_id, 'previous_status', v_status);
end;
$$;

revoke all on function cancel_order(text, order_status[]) from public;
grant execute on function cancel_order(text, order_status[]) to service_role;
