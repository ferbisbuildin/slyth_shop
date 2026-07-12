# Slyth Admin Panel — Implementation Plan

**Status:** Planning. No code written.
**Created:** 2026-07-12
**Depends on:** the live database (done), and real auth (does *not* exist yet — this plan builds it).

---

## 0. The blocker nobody can skip

There is no authentication in this app. `AuthView` is a mock that calls `onLoginSuccess()` with no verification, `@supabase/ssr` is not installed, and the schema has no notion of a user role. An "admin panel" bolted onto that is an **unlocked door to the entire database** — anyone who guesses `/admin` can refund money, edit prices, and read every customer's address.

So this plan is really two things in sequence:

1. **Real authentication** (the Phase 3 the main plan deferred), plus an admin role.
2. **The admin panel** on top of it.

The panel cannot be trusted until the gate is real. Auth is not optional scope — it is the first half of the work.

---

## 1. Threat model, stated plainly

Everything the admin panel does is what an attacker wants to do: change prices, read addresses, issue refunds to their own account, zero out stock. So the guiding rules:

- **Every `/admin` route and every `/api/admin/*` handler verifies the caller is an admin, server-side, on every request.** Never trust a cookie, a client flag, or "they got past the login page."
- **Admin identity is checked in the database, not just the app.** A compromised app process should still be constrained by RLS where possible.
- **The service-role key stays server-only** (already enforced by `server-only` in `lib/supabase/server.js`).
- **Admin actions are audited.** Who refunded what, who changed which price. A shared password gives you none of this — which is exactly why we chose per-user auth.

---

## 2. Architecture

```
                    ┌──────────────────────────────┐
   Google OAuth ───▶│  Supabase Auth               │
                    │  (@supabase/ssr, cookies)    │
                    └───────────────┬──────────────┘
                                    │ session (JWT in httpOnly cookie)
                    ┌───────────────▼──────────────┐
                    │  middleware.js               │
                    │  - refresh session           │
                    │  - gate /admin/** on is_admin │
                    └───────────────┬──────────────┘
                                    │
              ┌─────────────────────┼─────────────────────┐
              ▼                     ▼                     ▼
    app/(shop)/**           app/admin/**          app/api/admin/**
    (public store)          (Server Components,    (Route Handlers,
                             admin-gated)           re-verify admin,
                                                    service-role writes)
```

Two Supabase clients already exist (`lib/supabase/server.js` service-role, `lib/supabase/client.js` anon). Auth adds a **third**: an SSR cookie client (`@supabase/ssr`) that carries the logged-in user's session and is bound by RLS. Admin reads go through it where RLS suffices; privileged writes go through a Route Handler that re-checks `is_admin` and *then* uses the service role.

---

## 3. Data model additions

```sql
-- profiles: one row per auth user, created by a trigger on signup.
profiles (
  id          uuid PK references auth.users on delete cascade,
  email       citext,
  full_name   text,
  is_admin    boolean not null default false,
  created_at  timestamptz default now()
)

-- admin_audit_log: every privileged mutation, append-only.
admin_audit_log (
  id          uuid PK default gen_random_uuid(),
  actor_id    uuid references auth.users,
  action      text not null,          -- 'order.fulfil', 'product.price', 'refund.create'
  target_type text,                    -- 'order' | 'product' | 'coupon'
  target_id   text,
  detail      jsonb,                   -- before/after, amount, etc.
  created_at  timestamptz default now()
)
```

- `is_admin` defaults to **false**. The first admin is promoted by hand via a one-off SQL statement (documented, not a UI) — there is no "make me admin" button, ever.
- A `handle_new_user()` trigger inserts a `profiles` row on `auth.users` insert, so every signup gets a profile automatically.
- RLS on `profiles`: a user reads only their own row; only the service role writes `is_admin`.
- A SQL helper `is_admin(uid)` (SECURITY DEFINER) that RLS policies and the middleware both call, so "who is an admin" has one definition.

---

## 4. Order status workflow

The enum already supports fulfilment:

```
CREATED ─▶ PENDING_PAYMENT ─▶ PAID ──────▶ FULFILLED
                           └─▶ FAILED
CREATED ─▶ COD_CONFIRMED ──────────────────▶ FULFILLED
any paid/confirmed ─▶ CANCELLED / REFUNDED
```

The admin fulfilment actions and their guarded transitions (reusing `transitionOrderStatus`, which already refuses a transition from the wrong current state):

| Action | From → To | Side effect |
| :--- | :--- | :--- |
| Mark fulfilled | `PAID` or `COD_CONFIRMED` → `FULFILLED` | store tracking number |
| Cancel | `PAID`/`COD_CONFIRMED`/`CREATED` → `CANCELLED` | restock the variants |
| Refund | `PAID` → `REFUNDED` | call PhonePe refund API, restock |

Cancel and refund **restock** — the reverse of the guarded decrement in `create_order`. That belongs in a SQL function so it is atomic, same as order creation.

---

## 5. Phases

Sequential. Each ends verifiable. Auth before panel, always.

### Phase A — Authentication (the deferred Phase 3)
- [ ] `npm i @supabase/ssr`
- [ ] `lib/supabase/ssr.js` — cookie-based server client and a browser client
- [ ] Google OAuth in the Supabase dashboard (GCP consent screen + credentials), or email/password if Google is not wanted yet
- [ ] `profiles` table + `handle_new_user()` trigger + `is_admin()` helper (migration `0006`)
- [ ] `/login` route rewritten against real Supabase Auth; `/auth/callback` handler
- [ ] `middleware.js` refreshes the session on every request
- [ ] Rewrite the mock `AuthView`; wire `AuthClient` to the real sign-in
- [ ] **Verify:** sign in with Google, refresh page, session persists; sign out clears it; a second browser is not logged in

### Phase B — Admin gate
- [ ] Promote the first admin by hand (documented SQL), confirm `is_admin = true`
- [ ] Extend `middleware.js`: any `/admin/**` request without an admin session → redirect to `/login`
- [ ] `requireAdmin()` server helper used at the top of every admin Route Handler — belt *and* braces with the middleware
- [ ] `app/admin/layout.js` — admin shell (its own nav, not the storefront chrome), Server Component, re-checks admin
- [ ] `admin_audit_log` table (migration `0007`) + an `audit()` helper
- [ ] **Verify:** a logged-out user hitting `/admin` → `/login`; a logged-in *non-admin* → 403, not the panel; an admin → in. Test all three as real sessions, not by reading the code.

### Phase C — Orders (the core of running a shop)
- [ ] `/admin/orders` — table: id, date, customer, total (paise → `<Price>`), status badge, payment method. Filter by status, search by email/order id.
- [ ] `/admin/orders/[merchantOrderId]` — items, shipping address, payment timeline, status-change actions
- [ ] `POST /api/admin/orders/[id]/fulfil` — set `FULFILLED`, store tracking; audited
- [ ] `POST /api/admin/orders/[id]/cancel` — set `CANCELLED`, restock atomically; audited
- [ ] **Verify:** place a COD order on the store, see it appear in `/admin/orders`, mark it fulfilled, confirm the status and tracking persisted

### Phase D — Products & stock
- [ ] `/admin/products` — list with stock totals and an active toggle
- [ ] `/admin/products/[id]` — edit name, description, **price in rupees, converted to paise on save** (never store a float), category, badge, per-variant stock
- [ ] `/admin/products/new` — create, with variants
- [ ] `POST/PATCH /api/admin/products/**` — Zod-validated, `assertPaise` on every amount, audited
- [ ] Image upload: Supabase Storage bucket, or paste a URL for now (Cloudinary is a later optimisation)
- [ ] **Verify:** create a product in the panel, see it on `/shop`; edit a price, confirm the store reflects it and the stored value is integer paise; set stock to 0, confirm "Sold out"

### Phase E — Coupons & refunds
- [ ] `/admin/coupons` — list, create (percent/fixed, min order, expiry), activate/expire
- [ ] Reconcile the seed mismatch: the cart UI hardcodes `SLYTH20`/`FREE500`, the DB has `SLYTH10`/`FREESHIP`. Coupons become fully DB-driven; the hardcoded codes go.
- [ ] `POST /api/admin/orders/[id]/refund` — call the PhonePe refund API (client method to be added), transition `PAID → REFUNDED`, restock, audit. The `pg.refund.*` webhooks are already handled; this is the missing trigger.
- [ ] **Verify (sandbox):** create a coupon, use it at checkout; refund a paid sandbox order, confirm the PhonePe refund and the local state both moved

### Phase F — Dashboard
- [ ] `/admin` — revenue and order count over a selectable range, low-stock list (variants ≤ 5), best-sellers
- [ ] Metrics computed in SQL (a view or an RPC), not by pulling every order into JS
- [ ] Charts follow the `dataviz` guidance; money always via `<Price>`
- [ ] **Verify:** numbers reconcile against a hand-count of the orders table

---

## 6. What gets reused vs built

**Reused as-is:** `lib/money.js`, the `components/ui/` primitives, `transitionOrderStatus` and `getOrderByMerchantId` from `lib/orders.js`, the service-role client, the design system.

**Built new:** the SSR auth client, `profiles`/`audit`/`is_admin` schema, `requireAdmin()`, the `/admin` route tree and its API handlers, a restock SQL function, the PhonePe refund client method.

**Deliberately not the storefront's chrome:** `/admin` gets its own minimal layout. It is an internal tool, not a place to ship the announcement bar and newsletter popup.

---

## 7. Security checklist (must all hold before this is usable)

- [ ] Every `/api/admin/*` handler calls `requireAdmin()` before doing anything — verified by hitting each as a non-admin and getting 403
- [ ] `is_admin` can only be set by the service role; no API path exposes it
- [ ] Middleware gate and per-handler check are independent (defence in depth)
- [ ] Every mutation writes an `admin_audit_log` row
- [ ] The anon-role RLS gate from Phase 2 still passes (admin work must not loosen it) — re-run the Phase 2 verification
- [ ] No admin bundle ships the service-role key (the `server-only` guard already fails the build if it would)

---

## 8. Decisions taken (2026-07-12)

1. **Email/password sign-in.** Not Google OAuth. Self-contained, no GCP consent-screen setup, and no dependency on an external provider for an internal tool. This deviates from the main spec's §4.1, which specifies Google — the spec's choice still stands for *customer* sign-in if that is ever built; it is only the admin gate that uses a password.
2. **A boolean `is_admin`, not a role column.** One kind of admin. If fulfilment staff who can ship but not refund are ever needed, that is a migration from boolean to role, and it is cheap to do later precisely because the check is behind a single `is_admin()` helper.
3. **Refunds are deferred, with PhonePe.** Refunding requires the PhonePe payment routes, which do not exist. Building a refund button against a gateway we cannot call would be theatre. Phase E ships **coupons only**; the refund action waits for the payment work.
4. **Image handling: paste-a-URL for now.** The nine seeded products use local files in `public/images/`. A storage integration is not the bottleneck for an admin panel, and Cloudinary remains the spec's eventual choice. Phase D accepts a URL and validates it; upload comes later.

### Revised scope

| Phase | Status |
| :--- | :--- |
| A — Authentication (email/password) | build now |
| B — Admin gate + audit log | build now |
| C — Orders: list, detail, fulfil, cancel+restock | build now |
| D — Products: CRUD, per-variant stock | build now |
| E — Coupons (DB-driven) | build now |
| E — **Refunds** | **deferred** — needs PhonePe payment routes |
| F — Dashboard | build now |
```
