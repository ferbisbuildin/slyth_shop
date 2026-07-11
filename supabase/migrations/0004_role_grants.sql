-- Table-level privileges for the Supabase API roles.
--
-- RLS only *filters* rows a role is already allowed to read; it does not grant
-- the underlying table privilege. Migration 0001 created every table as the
-- `postgres` owner and never granted SELECT/INSERT/etc to anon, authenticated,
-- or service_role, so every API query failed with "permission denied for
-- table …" *before* any policy ran.
--
-- The legacy anon/service_role JWT keys masked this: they authenticated as
-- their namesake Postgres role through a path that carried default grants. The
-- new sb_publishable_ / sb_secret_ keys do not, which surfaced the omission.
--
-- Grants below are deliberately scoped, not blanket:
--   anon / authenticated get SELECT only. What they may actually read is still
--     decided by the RLS policies in 0002 -- SELECT permission without a
--     matching policy returns zero rows, which is exactly the intent for
--     orders/payments/coupons.
--   service_role gets full DML. It is the key our Route Handlers use, and it
--     bypasses RLS by design; it must be able to write orders and decrement
--     stock.

-- Read access for the public API roles. RLS narrows this to the active catalog.
grant select on all tables in schema public to anon, authenticated;

-- Full data access for the server-side role.
grant select, insert, update, delete on all tables in schema public to service_role;

-- Sequences, so inserts that use them work under these roles.
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

-- Apply the same defaults to anything created later, so a future migration does
-- not silently reintroduce the permission-denied bug.
alter default privileges in schema public
  grant select on tables to anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated, service_role;
