-- Authentication: profiles, the admin flag, and the audit log.
--
-- The security property that matters: is_admin defaults to false and can only
-- be set by the service role. There is no API path, RLS policy, or UI that
-- grants it -- the first admin is promoted by hand with a SQL statement, and
-- subsequent ones by an existing admin through an audited server action.
-- A "make me admin" button is exactly the bug this file exists to prevent.

-- ─── profiles ────────────────────────────────────────────────────────────────
create table profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       citext not null,
  full_name   text not null default '',
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index profiles_is_admin_idx on profiles (is_admin) where is_admin;

create trigger profiles_touch before update on profiles
  for each row execute function touch_updated_at();

-- Every auth.users insert gets a profile. SECURITY DEFINER because the signup
-- happens as the auth service, which has no rights on public.profiles.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ─── the single definition of "is this user an admin" ────────────────────────
-- Used by RLS policies and by the application's requireAdmin(). One definition,
-- so the database and the app cannot disagree.
create or replace function is_admin(uid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = uid), false);
$$;

-- ─── audit log ───────────────────────────────────────────────────────────────
-- Append-only. Every privileged mutation writes a row: who, what, to which
-- target, with a before/after payload.
create table admin_audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references auth.users (id) on delete set null,
  actor_email citext,
  action      text not null,          -- 'order.fulfil', 'product.update', …
  target_type text,                   -- 'order' | 'product' | 'coupon'
  target_id   text,
  detail      jsonb,
  created_at  timestamptz not null default now()
);

create index admin_audit_actor_idx   on admin_audit_log (actor_id);
create index admin_audit_created_idx on admin_audit_log (created_at desc);
create index admin_audit_target_idx  on admin_audit_log (target_type, target_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────────
alter table profiles        enable row level security;
alter table admin_audit_log enable row level security;

-- A user reads only their own profile. Note this policy exposes is_admin to the
-- owning user, which is fine -- knowing you are an admin is not a capability.
create policy "users read their own profile"
  on profiles for select
  to authenticated
  using (id = (select auth.uid()));

-- A user may update their own name, and nothing else. The column-level grant
-- below is what actually stops them writing is_admin; the policy alone would
-- not, because RLS gates rows, not columns.
create policy "users update their own profile"
  on profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- No INSERT or DELETE policy: profiles are created by the trigger and removed
-- by the cascade from auth.users.

-- Admins read the audit log. Nobody writes it through the API -- audit rows are
-- inserted by the service role inside the same request that performs the action.
create policy "admins read the audit log"
  on admin_audit_log for select
  to authenticated
  using (is_admin((select auth.uid())));

-- ─── grants ──────────────────────────────────────────────────────────────────
-- 0004 granted blanket SELECT on all tables to anon/authenticated, which now
-- includes profiles and admin_audit_log. RLS above restricts *which rows*, but
-- anon has no business touching either table at all.
revoke all on profiles        from anon;
revoke all on admin_audit_log from anon;

grant select on profiles to authenticated;
-- Column-scoped UPDATE. This is the line that makes is_admin unwritable by a
-- logged-in user: they simply have no privilege on that column, so even a
-- crafted PATCH through PostgREST is rejected by Postgres itself.
grant update (full_name) on profiles to authenticated;

grant select on admin_audit_log to authenticated;

grant select, insert, update, delete on profiles        to service_role;
grant select, insert                 on admin_audit_log to service_role;

grant execute on function is_admin(uuid) to authenticated, service_role;
