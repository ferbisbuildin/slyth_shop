-- 0011: earlier migrations revoked EXECUTE from PUBLIC, but Supabase also grants
-- it to anon/authenticated directly, so these SECURITY DEFINER functions were
-- callable by any browser via /rest/v1/rpc/* -- bypassing server-side pricing.
-- Only the server (service_role) may call them. is_admin stays callable: RLS
-- policies evaluate it as the querying role.
revoke execute on function create_order(text, text, text, payment_method, bigint, bigint, bigint, bigint, text, jsonb, text, boolean, jsonb, uuid) from anon, authenticated;
revoke execute on function cancel_order(text, order_status[]) from anon, authenticated;
revoke execute on function restock_order(uuid) from anon, authenticated;
revoke execute on function expire_stale_orders(interval) from anon, authenticated;
revoke execute on function rate_limit_hit(text, integer, integer) from anon, authenticated;
revoke execute on function enforce_coupon_limits() from anon, authenticated;
revoke execute on function handle_new_user() from anon, authenticated;

alter function touch_updated_at() set search_path = public;
