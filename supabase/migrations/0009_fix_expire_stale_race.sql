-- Fix race in expire_stale_orders: previous version selected then updated without
-- locking, so two concurrent cron invocations could both process the same order
-- (double count, competing restock). Add FOR UPDATE SKIP LOCKED and guard the
-- status transition so only one wins.

create or replace function expire_stale_orders(p_older_than interval default '30 minutes')
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_count integer := 0;
  v_updated integer;
begin
  for v_order in
    select id
      from orders
     where status in ('CREATED', 'PENDING_PAYMENT')
       and payment_method = 'PHONEPE'
       and created_at < now() - p_older_than
     for update skip locked
  loop
    -- Only one caller will update this row from CREATED/PENDING_PAYMENT to EXPIRED.
    update orders set status = 'EXPIRED'
     where id = v_order.id
       and status in ('CREATED', 'PENDING_PAYMENT');
    get diagnostics v_updated = row_count;
    if v_updated = 0 then
      continue;
    end if;
    perform restock_order(v_order.id);
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function expire_stale_orders(interval) from public;
grant execute on function expire_stale_orders(interval) to service_role;
