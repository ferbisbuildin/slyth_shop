-- Row-Level Security.
--
-- Threat model: NEXT_PUBLIC_SUPABASE_ANON_KEY ships in the client bundle. Treat
-- it as public. Anything the anon role can reach, the whole internet can reach.
--
-- The service-role key used by Route Handlers bypasses RLS entirely, so the
-- policies below constrain only browser traffic. Order creation, payment
-- mutation, and stock decrement all run server-side.
--
-- Enabling RLS with zero policies denies everything. Where a table has no
-- policy, that absence is deliberate, not an oversight.

alter table products    enable row level security;
alter table variants    enable row level security;
alter table coupons     enable row level security;
alter table orders      enable row level security;
alter table order_items enable row level security;
alter table payments    enable row level security;

-- ─── catalog: world-readable ─────────────────────────────────────────────────
-- The storefront is public. Only active products; a soft-deleted product must
-- not remain fetchable by slug.

create policy "active products are public"
  on products for select
  to anon, authenticated
  using (active);

-- Variants inherit their product's visibility. Stock counts are exposed, which
-- is intentional -- "Low stock" is a feature. If that ever becomes a business
-- concern, serve variants through a view that buckets the count.
create policy "variants of active products are public"
  on variants for select
  to anon, authenticated
  using (exists (
    select 1 from products p
    where p.id = variants.product_id and p.active
  ));

-- ─── coupons: no public read ─────────────────────────────────────────────────
-- Deliberately no SELECT policy. A readable coupons table is a coupon list.
-- Validation happens server-side in POST /api/orders under the service role.

-- ─── orders: owner-only read, no client write ────────────────────────────────
-- Signed-in users read their own orders. Guests cannot read any order through
-- the anon key: guest lookup is keyed on an email address, and an RLS policy
-- matching on email would let anyone enumerate orders by guessing addresses.
-- Guest order lookup goes through a Route Handler that checks possession of
-- the merchant_order_id, which is unguessable.

create policy "users read their own orders"
  on orders for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "users read their own order items"
  on order_items for select
  to authenticated
  using (exists (
    select 1 from orders o
    where o.id = order_items.order_id
      and o.user_id = (select auth.uid())
  ));

-- No INSERT/UPDATE/DELETE policy on orders or order_items, for any role.
-- A client that can insert an order can set total_paise = 1.

-- ─── payments: never client-readable ─────────────────────────────────────────
-- No policy at all. raw_payload holds the full gateway response, which can
-- contain masked instrument details and internal error codes. It has no reason
-- to leave the server.
