-- 0010: shipment tracking fields, coupon usage limits, site settings store.

-- ─── shipment tracking (local courier / India Post, entered by admin) ────────
alter table orders
  add column if not exists courier_name    text check (char_length(courier_name) <= 80),
  add column if not exists tracking_number text check (char_length(tracking_number) <= 80),
  add column if not exists tracking_url    text check (tracking_url ~ '^https?://' and char_length(tracking_url) <= 500),
  add column if not exists shipped_at      timestamptz;

-- ─── coupon usage limits ─────────────────────────────────────────────────────
alter table coupons
  add column if not exists max_uses           integer check (max_uses > 0),
  add column if not exists max_uses_per_email integer check (max_uses_per_email > 0);

-- Enforced at insert time inside create_order's transaction. Locking the coupon
-- row serialises concurrent redemptions, so two checkouts cannot both take the
-- last use. Orders that never completed don't count.
create or replace function enforce_coupon_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupon coupons%rowtype;
  v_used   integer;
begin
  if new.coupon_code is null then
    return new;
  end if;

  select * into v_coupon from coupons where code = new.coupon_code for update;
  if not found then
    return new;
  end if;

  if v_coupon.max_uses is not null then
    select count(*) into v_used from orders
     where coupon_code = new.coupon_code
       and status not in ('FAILED', 'EXPIRED', 'CANCELLED');
    if v_used >= v_coupon.max_uses then
      raise exception 'coupon limit reached' using errcode = 'check_violation';
    end if;
  end if;

  if v_coupon.max_uses_per_email is not null then
    select count(*) into v_used from orders
     where coupon_code = new.coupon_code
       and email = new.email
       and status not in ('FAILED', 'EXPIRED', 'CANCELLED');
    if v_used >= v_coupon.max_uses_per_email then
      raise exception 'coupon limit reached' using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_enforce_coupon_limits on orders;
create trigger orders_enforce_coupon_limits
  before insert on orders
  for each row execute function enforce_coupon_limits();

create index if not exists orders_coupon_idx on orders (coupon_code) where coupon_code is not null;

-- ─── site settings (categories, announcement, editable site text) ────────────
-- Replaces storing config as "latest row" in admin_audit_log.
create table if not exists site_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

alter table site_settings enable row level security;
-- No policies: read and written only through the service role on the server.

-- Carry over the current config from the audit log, if any.
insert into site_settings (key, value)
select 'categories', detail from admin_audit_log
 where action = 'catalog.categories_config'
 order by created_at desc limit 1
on conflict (key) do nothing;

insert into site_settings (key, value)
select 'announcement', detail from admin_audit_log
 where action = 'site.announcement'
 order by created_at desc limit 1
on conflict (key) do nothing;

-- ─── support messages (Support page contact form) ────────────────────────────
create table if not exists support_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  email       citext not null check (char_length(email) <= 200),
  order_ref   text check (char_length(order_ref) <= 63),
  message     text not null check (char_length(message) between 1 and 2000),
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists support_messages_created_idx on support_messages (created_at desc);

alter table support_messages enable row level security;
-- No policies: written by POST /api/support and read by admins, both via the service role.

-- ─── shared rate limiter (free; replaces needing Redis) ──────────────────────
-- Fixed window per key, shared by every server instance. Returns 0 when the
-- request is allowed, else seconds until the window resets.
create unlogged table if not exists rate_limits (
  key          text primary key,
  window_start timestamptz not null,
  hits         integer not null
);
alter table rate_limits enable row level security;

create or replace function rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row rate_limits%rowtype;
begin
  insert into rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                    then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                    then now() else r.window_start end
  returning * into v_row;

  if v_row.hits <= p_limit then
    return 0;
  end if;
  return greatest(1, ceil(extract(epoch from (v_row.window_start + make_interval(secs => p_window_seconds) - now())))::integer);
end;
$$;

revoke all on function rate_limit_hit(text, integer, integer) from public;
grant execute on function rate_limit_hit(text, integer, integer) to service_role;

-- ─── run the stale-order sweep every 15 minutes (pg_cron, free on Supabase) ──
-- Without this, abandoned PhonePe checkouts hold stock until the daily cron.
create extension if not exists pg_cron;
select cron.unschedule('expire-stale-orders')
 where exists (select 1 from cron.job where jobname = 'expire-stale-orders');
select cron.schedule('expire-stale-orders', '*/15 * * * *', $$select public.expire_stale_orders()$$);
