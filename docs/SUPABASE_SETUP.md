# Supabase Setup

**Status:** Migrations written and validated against real Postgres 15. Project not yet created — that needs credentials only you can issue.

Everything below is the part I cannot do for you: creating the project, and holding the service-role key.

---

## 1. Create the project

Per spec §3.1, sign up with the **dedicated business master email** (`shop.slyth@…`), not a personal account. Infrastructure that outlives the engagement should not be tied to a personal login.

- Region: **Mumbai (`ap-south-1`)** — the customers are in India, and every millisecond of database latency lands on the checkout path.
- Save the database password somewhere real. It is shown once.

## 2. Lock down the Data API

Project settings → API. The spec (§3.2) is right about this:

| Setting | Value | Why |
| :--- | :--- | :--- |
| Enable Data API | **on** | Next.js talks to Supabase Auth directly. |
| Automatically expose new tables | **off** | A new table must not become world-readable the moment it is created. |
| Enable automatic RLS | **on** | Defence in depth; `0002_rls_policies.sql` enables it explicitly anyway. |

## 3. Collect the keys

Project settings → API keys.

| Key | Goes in | Exposure |
| :--- | :--- | :--- |
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` | Public. |
| `anon` / publishable | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Public.** Ships in the browser bundle by design. Safe only because RLS constrains it. |
| `service_role` / secret | `SUPABASE_SERVICE_ROLE_KEY` | **Full database access. Bypasses RLS entirely.** |

The service-role key is equivalent to the database password. It belongs in `.env.local` (gitignored) and in your host's secret store. Never `NEXT_PUBLIC_`, never in a client component, never in a commit. If it leaks, rotate it immediately — anyone holding it can read every order and every address.

## 4. Apply the migrations

SQL Editor, in order. Each is idempotent; re-running is safe.

```
supabase/migrations/0001_initial_schema.sql   -- tables, enums, constraints, triggers
supabase/migrations/0002_rls_policies.sql     -- row-level security
supabase/migrations/0003_seed_catalog.sql     -- the 9 products from App.jsx
```

Or with the CLI:

```bash
npx supabase link --project-ref <ref>
npx supabase db push
```

## 5. Verify

```sql
-- 9 products, 23 variants, 2 coupons
select
  (select count(*) from products) as products,
  (select count(*) from variants) as variants,
  (select count(*) from coupons)  as coupons;

-- Every table must show rowsecurity = true
select tablename, rowsecurity from pg_tables
where schemaname = 'public' order by tablename;
```

Then confirm the anon key really is constrained. In the SQL Editor:

```sql
set role anon;
select count(*) from orders;    -- must be 0
select count(*) from coupons;   -- must be 0
select count(*) from products;  -- must be 9
reset role;
```

If `orders` returns anything other than 0, **stop** and do not deploy. Something is wrong with RLS and customer addresses are readable by the public key.

## 6. Point the app at it

```bash
cp .env.local.example .env.local
# fill in the three Supabase values, plus:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # -> CRON_SECRET
```

```bash
npm run build && npx next start
curl -H "Authorization: Bearer $CRON_SECRET" "localhost:3000/api/health?db=1"
# {"status":"ok","db":"reachable"}   <- the database answered
```

`db: "not_configured"` means the env vars did not load. `db: "unreachable"` means they loaded and the query failed — check the service-role key.

---

## What the schema enforces

These were verified by attempting the violation against Postgres 15 and confirming the database rejected it. They are not aspirations.

| Invariant | Constraint |
| :--- | :--- |
| No product priced below ₹1 | `price_paise >= 100` — PhonePe's documented minimum |
| A "sale" price is really a discount | `compare_at_paise > price_paise` |
| Order totals must close | `total = subtotal - discount + shipping` |
| A discount cannot exceed the subtotal | `discount_paise <= subtotal_paise` |
| `merchantOrderId` satisfies PhonePe | `~ '^[A-Za-z0-9_-]{1,63}$'` |
| **A replayed webhook cannot double-credit** | unique `(provider, provider_txn_id)` |
| Stock never goes negative | `stock_qty >= 0` |

The last one in bold is the load-bearing guarantee for payments. PhonePe delivers webhooks **at least once**, so the same `checkout.order.completed` will arrive twice sooner or later. The unique index means the second insert fails rather than crediting the order again — the safety is structural, not a matter of the handler remembering to check.

## What RLS enforces

Verified by querying as the `anon` role:

| Table | anon can read | anon can write |
| :--- | :--- | :--- |
| `products` | active only | no |
| `variants` | of active products only | no |
| `coupons` | **nothing** | no |
| `orders` | **nothing** (signed-in users see only their own) | no |
| `order_items` | **nothing** (ditto) | no |
| `payments` | **nothing** | no |

`coupons` has no read policy on purpose: a readable coupons table is a coupon list. Validation happens server-side.

`orders` has no *guest* read policy on purpose. Matching on email would let anyone enumerate orders by guessing addresses. Guest lookup goes through a Route Handler that requires the unguessable `merchant_order_id`.

`payments` has no policy at all — `raw_payload` holds the full gateway response.

---

## Known gap, for Phase 1

`lib/products.js` returns `pricePaise` (an integer). The existing components call `formatPrice(product.price, currency)` — a `price` field that no longer exists, passed to a function that **ignores its `currency` argument entirely** and always renders `₹`.

That currency prop is threaded through 14 components and read by none of them. Phase 1 replaces those call sites with the `<Price>` primitive from `DESIGN_SYSTEM.md`, which takes paise and formats through `lib/money.js`. Until then, the catalog components will not render from the database.

This is expected. Phase 2 builds the data layer; Phase 1 consumes it.
