# Slyth E-Commerce — Implementation Plan & Build Log

**Status:** Planning complete, execution not started
**Last updated:** 2026-07-09
**Supersedes:** Sections 2.2 and 1 (architecture diagram) of `ecommerce_technical_specification.md`

---

## 0. Corrections to the Original Spec

Three assumptions in the original brief turned out to be wrong once the code was read. Recording them here so nobody re-litigates them later.

| Assumption | Reality |
| :--- | :--- |
| "Frontend is done, html css only" | Frontend is Next.js 15 (App Router) + React 19 + **Tailwind CSS v4**, already componentised into 24 `.jsx` files. No Tailwind migration is needed — it is already done. |
| "Backend is Python/FastAPI on Render" | `backend/` is an empty directory. Nothing has been written. Given the frontend is already Next.js, a separate Python service buys nothing here and costs a cold-start on the payment path. **Decision: use Next.js Route Handlers.** |
| "Payments are the only missing piece" | Payments are missing, but so are: the database, authentication, real routing, and order persistence. The checkout page is a visual mock with `Place Successful Order` / `Simulate Gateway Fail` buttons and a raw card-number input. |

### Decisions taken (2026-07-09)

1. **Backend = Next.js Route Handlers.** No Python, no Render, no UptimeRobot keepalive. One language, one deploy, no cold start in front of a payment. Still $0/month. *This deviates from the written spec and needs client sign-off before we ship.*
2. **Real routing before payments.** PhonePe's `redirectUrl` must point at a real URL. Building the payment flow on top of the `useState`-based fake router in `App.jsx` guarantees rework, so routing is split first.
3. **Card fields are deleted, not disabled.** PhonePe hosts the card form. Our server must never see a PAN or CVV. See §6.

---

## 1. Current State (verified by reading the code, 2026-07-09)

### What exists

As originally found, before the Phase 0 restructure:

```
slyth/
├── ecommerce_technical_specification.md
├── backend/                    ← EMPTY
└── frontend/                   ← the git repo lived here
    ├── app/
    │   ├── layout.js           ← metadata + JSON-LD Store schema
    │   ├── page.js             ← renders <App/>, nothing else
    │   └── globals.css         ← Tailwind v4 + @theme tokens
    ├── components/             ← 24 .jsx files, ~6,300 lines
    ├── utils/format.js
    └── public/images/          ← 7 product/brand images
```

After Phase 0. Because Route Handlers *are* the backend, `frontend/` no
longer named a real boundary — it held the entire application. It was
flattened to the repo root and `backend/` was removed.

```
slyth/                          ← git repo root == Next.js root
├── app/                        ← routes; later app/api/* Route Handlers
├── components/
├── lib/                        ← (to be created) money, supabase, phonepe
├── utils/
├── public/images/
├── docs/                       ← this plan, the design system, the spec
└── package.json
```

- **Styling:** Tailwind v4 via `@import "tailwindcss"` and a `@theme` block defining `--font-gothic`, `--font-cinzel`, `--color-slyth-red`. `@tailwindcss/postcss` is the only PostCSS plugin. Components already use utility classes throughout.
- **Routing:** There is none. `app/page.js` renders `App.jsx`, which holds `const [activePage, setActivePage] = useState('home')` and a `switch` in `renderActiveView()`. Every "page" is a client-side branch. Consequences: no SSR/SSG for the catalog (so the SEO the spec asks for does not happen), no shareable URLs, no back button, and nowhere for a payment gateway to redirect to.
- **Data:** `initialProducts` is a hardcoded 9-element array literal at `components/App.jsx:36`. Cart is seeded with two hardcoded items. Wishlist is seeded with `[3, 5]`.
- **Auth:** `AuthView.jsx` exists and calls `onLoginSuccess(userData)`, which just does `setUser(userData)`. No provider, no token, no session.
- **Checkout:** `CheckoutView.jsx:459-480` renders two buttons — "Place Successful Order" and "Simulate Gateway Fail". `CheckoutView.jsx:414-457` renders a card number / expiry / CVV form. Nothing is transmitted anywhere.
- **VCS:** Not a git repository.

### What this means

The frontend is a high-fidelity, fully-styled prototype. It is not a partially-wired application. Everything below the presentation layer has to be built.

---

## 2. Target Architecture

```
                    ┌─────────────────────────────────┐
                    │   Next.js 15 (App Router)       │
                    │   Cloudflare Pages / Vercel     │
                    ├─────────────────────────────────┤
                    │  Server Components  │  /api/*   │
                    │  (catalog SSG/SSR)  │  (Route   │
                    │                     │  Handlers)│
                    └──────────┬──────────┴─────┬─────┘
                               │                │
                 ┌─────────────▼──┐   ┌─────────▼──────────┐
                 │ Supabase Auth  │   │ Supabase Postgres  │
                 │ (Google OAuth) │   │ (service-role key, │
                 │                │   │  server-side only) │
                 └────────────────┘   └─────────┬──────────┘
                                                │
                    ┌───────────────────────────▼──────────┐
                    │  PhonePe PG v2 (Standard Checkout)   │
                    │  hosted payment page + webhook       │
                    └──────────────────────────────────────┘
```

The service-role key never reaches the browser. It is read from the environment inside Route Handlers only. The browser talks to Supabase Auth directly (anon key, RLS enforced) and to our own `/api/*` routes for anything that mutates money or inventory.

---

## 3. Data Model

Tables in Supabase Postgres. RLS on for every table; the service-role key used by our Route Handlers bypasses it, per spec §3.2.

```sql
products      (id, slug, name, description, price_paise, compare_at_paise,
               category, collection, color, badge, rating, image_url,
               best_seller, trending, active, created_at)

variants      (id, product_id → products, size, sku, stock_qty)

orders        (id, merchant_order_id UNIQUE, user_id → auth.users NULL,
               email, phone, status, subtotal_paise, discount_paise,
               shipping_paise, total_paise, shipping_address JSONB,
               payment_method, phonepe_order_id, created_at, updated_at)

order_items   (id, order_id → orders, product_id, variant_id,
               name_snapshot, price_paise_snapshot, qty)

payments      (id, order_id → orders, provider, provider_order_id,
               provider_txn_id, state, amount_paise, raw_payload JSONB,
               created_at)

coupons       (code PK, type, value, min_order_paise, active, expires_at)
```

Two rules that matter:

- **All money is `BIGINT` paise.** PhonePe's `amount` field is in paise and its minimum is `100`. Floats do not touch currency anywhere in this codebase.
- **`order_items` snapshots name and price.** A product's price changing next month must not retroactively change what a customer was charged last month.

`orders.status` state machine:

```
CREATED → PENDING_PAYMENT → PAID       → FULFILLED
                          → FAILED
                          → EXPIRED
CREATED → COD_CONFIRMED → FULFILLED
any     → REFUNDED
```

---

## 4. PhonePe Integration (verified against docs, 2026-07-09)

Using **PG v2 Standard Checkout**, not the deprecated v1 `X-VERIFY` checksum flow. Anything you find online showing `X-VERIFY: sha256(base64payload + path + salt) + "###" + saltIndex` is v1 — do not use it.

### 4.1 Endpoints

| Purpose | Method | Sandbox | Production |
| :--- | :--- | :--- | :--- |
| OAuth token | `POST` | `https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token` | `https://api.phonepe.com/apis/identity-manager/v1/oauth/token` |
| Create payment | `POST` | `https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay` | `https://api.phonepe.com/apis/pg/checkout/v2/pay` |
| Order status | `GET` | `https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/order/{merchantOrderId}/status` | `https://api.phonepe.com/apis/pg/checkout/v2/order/{merchantOrderId}/status` |

### 4.2 Auth token

`Content-Type: application/x-www-form-urlencoded`, body `client_id`, `client_version`, `client_secret`, `grant_type=client_credentials`.

Response: `{ access_token, issued_at, expires_at, token_type: "O-Bearer" }`.

Cache the token in module scope keyed on `expires_at`; refresh ~60s before expiry. Do not fetch a fresh token per request.

### 4.3 Create payment

```
POST /checkout/v2/pay
Content-Type: application/json
Authorization: O-Bearer <access_token>

{
  "merchantOrderId": "<= 63 chars, [A-Za-z0-9_-] only>",
  "amount": <paise, minimum 100>,
  "expireAfter": 900,
  "paymentFlow": {
    "type": "PG_CHECKOUT",
    "merchantUrls": { "redirectUrl": "https://slyth.fit/order/<merchantOrderId>" }
  },
  "metaInfo": { "udf1": "<internal order uuid>" }
}
```

Response: `{ orderId, state: "PENDING", expireAt, redirectUrl }`. We send the browser to `redirectUrl`.

### 4.4 Webhook

PhonePe `POST`s to a URL we configure in the PhonePe dashboard, along with a username and password we choose there.

- **Auth header:** `Authorization: SHA256(username:password)` — the *hex digest of the literal string* `username:password`. Compare against a precomputed digest using a **constant-time** comparison (`crypto.timingSafeEqual`). It is not HMAC and not Basic auth, despite what several blog posts claim.
- **Events:** `checkout.order.completed`, `checkout.order.failed`, `pg.refund.completed`, `pg.refund.failed`.
- **Trust `payload.state`, keyed off `event`.** The docs explicitly say to ignore the `type` field.
- **Must return 2xx within 3–5 seconds** or PhonePe retries.
- **Webhooks are at-least-once.** Handler must be idempotent — key on `payload.orderId` + `payload.state`, and make the order-status transition a conditional `UPDATE ... WHERE status = 'PENDING_PAYMENT'` so a replay is a no-op.

### 4.5 Trust model

The redirect back to `/order/[id]` is a **navigation, not a payment result**. A user can hit that URL by hand. The order page must call our own status endpoint, which in turn calls PhonePe's Order Status API, and must never mark an order paid based on anything in the query string.

Webhook and status-poll race each other. Both write through the same idempotent transition function. Whichever lands first wins; the second is a no-op.

---

## 5. Environment Variables

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server-only, never NEXT_PUBLIC_

# PhonePe
PHONEPE_CLIENT_ID=
PHONEPE_CLIENT_SECRET=
PHONEPE_CLIENT_VERSION=
PHONEPE_ENV=SANDBOX               # SANDBOX | PRODUCTION
PHONEPE_WEBHOOK_USERNAME=
PHONEPE_WEBHOOK_PASSWORD=

# App
NEXT_PUBLIC_SITE_URL=https://slyth.fit

# Cron — gates GET /api/health?db=1. See docs/CRON_KEEPALIVE.md
CRON_SECRET=
```

`SUPABASE_SERVICE_ROLE_KEY` and the four `PHONEPE_*` secrets grant full database access and the ability to move money. They belong in the host's secret store, in `.env.local` (gitignored), and nowhere else. Never in `NEXT_PUBLIC_*`, never in a client component, never committed.

---

## 6. PCI-DSS: why the card form is deleted

`CheckoutView.jsx:414-457` currently collects a card number, expiry, and CVV into React state.

With PhonePe's hosted checkout, the customer enters those on **PhonePe's** page. Our origin never receives them. That keeps us in PCI-DSS **SAQ-A** — the lightest possible compliance scope, essentially "we redirect to a compliant processor."

If a PAN ever touches our JavaScript, our server logs, or our error tracker, scope escalates to SAQ-A-EP and the annual audit obligations that come with it. Storing a CVV is prohibited outright, at any scope, even encrypted.

Leaving the fields present-but-disabled is the failure mode to avoid: dead code that accepts card numbers is one careless `disabled={false}` from a breach. **The inputs and their state are removed entirely**, along with the `Place Successful Order` / `Simulate Gateway Fail` buttons.

---

## 7. Execution Phases

Sequential. Each phase ends in a working, verifiable state. No phase starts before the one above it is checked off.

### Phase 0 — Foundation ✅ 2026-07-09
- [x] Merge the unmerged `full-frontend` branch (Vite→Next.js migration) into `main`
- [x] Move the repo root up from `frontend/` and flatten the app to it; `backend/` deleted (empty; superseded by Route Handlers)
- [x] Root `.gitignore` hard-excluding `.env*`; verified `.env.local` is ignored and `.env.local.example` is not
- [x] `.env.local.example` with every key from §5, values blank
- [x] `GET /api/health` (liveness) and `GET /api/health?db=1` (authenticated DB ping) — see `docs/CRON_KEEPALIVE.md`
- [x] Confirm `npm run build` passes from the new root

### Phase 0.5 — Design system ✅ 2026-07-10
See `DESIGN_SYSTEM.md` for the full extraction.
- [x] Extend `@theme` with named tokens (`--radius-panel`, `--radius-modal`, `--text-micro`, `--text-label`, `--color-canvas`, `--color-void`)
- [x] Build `components/ui/` primitives — `Button`, `Panel`, `Card`, `Input`, `Badge`, `SectionHeading`, `PageTitle`, `Modal`, `Price`
- [x] Fold `duration-750` into `duration-700` — consistency, not a bug (see the correction in `DESIGN_SYSTEM.md` §5)
- [x] Repay the a11y debt: a `focus-ring` utility, baked into every primitive. Was 47 × `outline-none` against 0 × `focus-visible`.
- [x] Global `prefers-reduced-motion` block, plus `motion-reduce:` on every primitive transition
- [x] Collapse the drift: 357 replacements, all 35 values gone from real `className` strings
- [x] Fix contrast: 60 × `text-zinc-500` → `zinc-400` on labels and body copy (4.14:1 measured, AA needs 4.5:1)

### Phase 1 — Routing (SPA → real Next.js routes) ✅ 2026-07-10
- [x] `app/(shop)/layout.js` renders `Chrome` (Navbar + Footer + overlays). The layout is a Server Component; `Chrome` is the only client boundary.
- [x] Split each `activePage` branch into a route: `/`, `/shop`, `/product/[slug]`, `/cart`, `/checkout`, `/account`, `/wishlist`, `/track`, `/support`, `/login`, `/collections`, `/pages/[slug]`
- [x] `lib/navigate.js` maps the legacy `onNavigate(page, params)` contract onto real paths, in one place
- [x] `CartProvider` / `WishlistProvider` / `UIProvider`, persisted to `localStorage`, hydrated in an effect
- [x] Delete `App.jsx`
- [x] Convert all money to integer paise — `pricePaise`, `compareAtPaise`, `totalPaise`
- [x] Verify: 16 routes and query-param variants return 200; content is in the server HTML; `/product/[slug]` emits Product JSON-LD

Deferred, deliberately: the view components still take props rather than reading context directly. Nine thin `*Client.jsx` adapters translate at the boundary. Rewriting 6,300 lines of view internals in the same commit that moved the routes would have made the diff unreviewable. They can be collapsed one at a time.

### Phase 2 — Database
Code complete and validated against Postgres 15. Remaining items need credentials only the account owner can issue — see `docs/SUPABASE_SETUP.md`.
- [ ] **(you)** Create Supabase project on the dedicated master email (spec §3.1), region `ap-south-1`
- [ ] **(you)** Apply the three migrations, fill `.env.local`
- [x] Schema as versioned migrations in `supabase/migrations/` — money is `BIGINT` paise throughout, with CHECK constraints enforcing the total arithmetic
- [x] RLS: `products`/`variants` public-readable (active only); `coupons`/`orders`/`order_items`/`payments` deny-all to `anon`
- [x] Seed `products` from the `initialProducts` literal — 9 products, 23 variants, 2 coupons; idempotent
- [x] `lib/supabase/server.js` (service-role, `server-only`-guarded) and `lib/supabase/client.js` (anon)
- [x] `lib/money.js` — paise-only arithmetic, 43 unit tests
- [x] `lib/products.js` — catalog reads for Server Components, via the anon key
- [ ] Verify: `/shop` and `/product/[slug]` render from the database, `initialProducts` deleted — **blocked on Phase 1**, since components still call `formatPrice(product.price)` and the query layer now returns `pricePaise`

Images stay in `public/images/` for now. Cloudinary is a Phase 6 optimisation, not a prerequisite.

### Phase 3 — Auth
- [ ] Google OAuth: GCP project → consent screen → credentials → paste into Supabase Auth
- [ ] `signInWithOAuth({ provider: 'google' })`, callback route, session in cookies via `@supabase/ssr`
- [ ] Middleware refreshes the session; `/account` is protected
- [ ] Rewrite `AuthView.jsx` against real Supabase Auth
- [ ] Verify: sign in, refresh page, session survives; sign out clears it

### Phase 4 — Orders (no payment yet)
- [ ] `lib/money.js` — paise-only helpers, no float arithmetic
- [ ] `POST /api/orders` — validate the cart **server-side** (re-read prices and stock from the DB; never trust the client's amounts), apply coupon, write `orders` + `order_items`, return `merchantOrderId` and the authoritative total
- [ ] `GET /api/orders/[merchantOrderId]` — owner or matching email only
- [ ] Wire `CheckoutView` to `POST /api/orders`; remove card fields and simulate buttons (§6)
- [ ] COD path: `CREATED → COD_CONFIRMED`, cart cleared, done
- [ ] Verify: a COD order persists correctly and appears in `/account`

### Phase 5 — PhonePe
- [ ] `lib/phonepe/client.js` — token cache, `createPayment()`, `getOrderStatus()`, env-switched base URLs
- [ ] `POST /api/payments/phonepe/create` — order must be `CREATED`; call create-payment; store `phonepe_order_id`; `CREATED → PENDING_PAYMENT`; return `redirectUrl`
- [ ] `POST /api/payments/phonepe/webhook` — `timingSafeEqual` on the SHA256 header; switch on `event`; idempotent conditional transition; return 200 fast
- [ ] `GET /api/payments/phonepe/status/[merchantOrderId]` — calls PhonePe Order Status, reconciles, returns our state
- [ ] `app/order/[merchantOrderId]/page.js` — the `redirectUrl` landing. Polls the status endpoint. Never reads payment state from the query string (§4.5)
- [ ] Decrement `variants.stock_qty` on the `→ PAID` transition, inside the same transaction
- [ ] Verify against sandbox: success, failure, user-abandons-page, webhook-replayed-twice, webhook-arrives-before-redirect

### Phase 6 — Hardening
- [ ] Rate-limit `/api/orders` and `/api/payments/*`
- [ ] Zod schemas on every Route Handler input
- [ ] Structured logging with **secrets and PANs redacted**
- [ ] `generateMetadata` per product; `sitemap.xml`; `robots.txt`
- [ ] Order-confirmation email
- [ ] Verify: `npm run build` clean, Lighthouse SEO ≥ 95 on a product page

### Phase 7 — Go-live
- [ ] Deploy to Cloudflare Pages; set secrets in the host's store
- [ ] Register the production webhook URL + credentials in the PhonePe dashboard
- [ ] Flip `PHONEPE_ENV=PRODUCTION`; run one real ₹1 transaction end-to-end; refund it
- [ ] Client sign-off on the Next.js-instead-of-Python deviation (§0)

---

## 8. Build Log

Append-only. One entry per work session: what changed, what was verified, what broke.

| Date | Phase | Change | Verified |
| :--- | :--- | :--- | :--- |
| 2026-07-09 | — | Read the codebase; found Tailwind v4 already in place and `backend/` empty. Confirmed PhonePe PG v2 endpoints against live docs. Wrote this plan. | n/a |
| 2026-07-09 | — | Extracted `docs/DESIGN_SYSTEM.md` from the existing components by counting utility-class frequency across all 24 files. Found a bimodal distribution: 10 tokens carry the design, ~60 one-offs are drift. | Counts reproducible via `grep -oh` over `components/*.jsx` |
| 2026-07-09 | 0 | Merged `full-frontend` (1 unmerged commit: Vite→Next.js) into `main`. Branches had diverged; merge was clean, no conflicts. | Merged tree builds; Vite artifacts gone |
| 2026-07-09 | 0 | Moved the git root from `frontend/` up to the project root, then flattened the app into it. `frontend/` no longer named a real boundary once Route Handlers became the backend. Deleted empty `backend/`. Docs to `docs/`. | 45 renames detected, not delete+add; `git log --follow` traces history across both moves; `npm run build` green from new root |
| 2026-07-09 | 0 | Root `.gitignore` hard-excluding `.env*`, allowing `.env.local.example`. | `git check-ignore` confirms `.env.local` ignored, template not |
| 2026-07-09 | 0 | `GET /api/health` — public liveness plus an authenticated `?db=1` DB ping to defeat Supabase's 7-day idle pause. Bearer token, constant-time compare, fails closed. | 8-case matrix against `next start` in both env states: 200 liveness / 401 wrong token / 401 no token / 401 token-in-query / 200 correct token / 200 lowercase scheme / 503 when `CRON_SECRET` unset |
| 2026-07-09 | 0 | **Bug found and fixed.** `await import('@supabase/supabase-js')` on an uninstalled package made webpack emit a module that threw `MODULE_NOT_FOUND` at route load, *before* the env guard could skip it. Every authenticated request 500'd — but only in a production build, not `next dev`. Fixed via `serverExternalPackages` in `next.config.mjs`. | Reproduced the 500, applied fix, re-ran the full matrix: correct token now 200 |
| 2026-07-10 | 2 | Schema, RLS, and seed as three idempotent migrations. Money is `BIGINT` paise everywhere; `orders` carries a CHECK that `total = subtotal - discount + shipping`, so an inconsistent total cannot be persisted. | Applied all three to a throwaway Postgres 15 in Docker. Attempted each violation and confirmed rejection: price < ₹1, `compare_at <= price`, rating > 5.0, negative stock, inconsistent total, discount > subtotal, illegal `merchant_order_id` charset, >63-char id |
| 2026-07-10 | 2 | Unique index on `(provider, provider_txn_id)` where the txn id is non-null. This is what makes PhonePe's at-least-once webhook delivery safe: a replayed `checkout.order.completed` fails the insert rather than crediting twice. | Inserted the same `transactionId` twice — second insert raised `unique_violation`. Multiple NULL txn ids still permitted (partial index) |
| 2026-07-10 | 2 | RLS verified by querying **as the `anon` role**, not by reading the policy text. | anon sees 1 active product, 1 variant, and **zero** rows from `coupons`, `orders`, `order_items`, `payments`. anon `INSERT` on `orders` and `UPDATE` on `products` both denied with `insufficient_privilege` |
| 2026-07-10 | 2 | `lib/money.js` — integer paise, `assertPaise` at every trust boundary, percent discounts floor (favouring the merchant by <1 paisa), fixed discounts clamp to the subtotal. | 43 unit tests, `npm test`. Covers the `19.99 * 100 = 1998.9999999999998` truncation trap, en-IN lakh grouping (`₹1,23,456`), and a ₹500 coupon on a ₹300 cart clamping instead of going negative |
| 2026-07-10 | 2 | `lib/supabase/server.js` guarded with `server-only` so the service-role key cannot reach a browser bundle. | Deliberately imported it from a `'use client'` component: build failed with *"You're importing a component that needs server-only"*. Guard is real, not decorative |
| 2026-07-10 | 2 | **Latent bug found, not fixed.** `utils/format.js` exports `formatPrice(priceInINR)` — it takes a `currency` argument at all 11 call sites and **ignores it**, always rendering `₹`. The `currency` prop is threaded through 14 of 24 components and read by none. The Navbar currency switcher does nothing. | `grep` for `currency ===`/`USD`/`EUR` across `components/` returns no matches. Deferred to Phase 1, where `<Price>` replaces these call sites |
| 2026-07-10 | 0.5 | Nine primitives in `components/ui/`, each absorbing the tokens and the focus ring. A `focus-ring` utility and a global `prefers-reduced-motion` block land in `globals.css`. `Modal` gains a focus trap, Escape, and focus restoration — the originals had none, so opening one with a keyboard stranded the user behind it. | Built stylesheet contains `.focus-ring:focus-visible{box-shadow:…}`, the reduced-motion media block, and every named token. Server-rendered markup carries `htmlFor`, `aria-invalid`, `aria-describedby`, `role="alert"`, `type="button"` |
| 2026-07-10 | 0.5 | **My own claim was wrong.** An earlier draft of `DESIGN_SYSTEM.md` asserted `duration-750` generated no CSS and the product-card zoom never animated. Tailwind v4 generates arbitrary numeric values on demand; `.duration-750` compiles to `transition-duration:.75s`. Corrected in both documents. | Read the built stylesheet |
| 2026-07-10 | 0.5 | **Trap worth knowing.** Tailwind v4 scans *every* file including markdown, so the drift table in `DESIGN_SYSTEM.md` makes Tailwind emit `.rounded-3xl` and `.duration-750` — it sees the names in prose. Class names inside JSDoc comments do the same. Grepping the built CSS therefore proves nothing about source usage. | Roughly two hours lost before the cause was found; documented in `DESIGN_SYSTEM.md` §9 |
| 2026-07-10 | 0.5 | Drift sweep: 357 replacements, 35 values collapsed. Contrast fix: 60 × `text-zinc-500` → `zinc-400` on labels and body copy. | `zinc-500` on `bg-white/3` over black measures **4.14:1** (computed, not estimated); AA needs 4.5:1. `zinc-400` is 7.81:1. 79 decorative eyebrows keep `zinc-500` deliberately |
| 2026-07-10 | 1 | Twelve routes under `app/(shop)/`. `App.jsx` deleted. Cart, wishlist and overlay state lifted into providers. Chrome components rewritten against context and `next/link`. Skip-to-content link added. | 16 routes and query-param variants return 200 against `next start`; content appears in server HTML; real `<a href>` anchors present; per-route `<title>`; `noindex` on `/checkout` and `/account`; 9 static pages prerender. Home First Load JS 141 kB → 111 kB |
| 2026-07-10 | 1 | All money converted to integer paise across every view. `formatPrice` survives as a deprecated shim that takes paise and **throws** on a rupee float. | The old `formatPrice`, handed `189900` paise, renders `₹1,89,900` — a hundredfold error with no exception. Verified `/cart`, `/checkout`, `/account`, `/wishlist` render no `NaN` and no `₹undefined` |
| 2026-07-10 | 1 | **Three bugs surfaced by the paise conversion.** `ShopView` sorted with `b.id - a.id` on uuid strings (`NaN`, sort silently did nothing). Its max-price filter compared a rupee slider against a paise field, which would have hidden the whole catalog. `BundleBuilderModal` quoted `₹5,163.54` — bundles now round down to a whole rupee. | GST keeps its paise deliberately: a tax line legitimately has sub-rupee precision, a product price does not |
| 2026-07-10 | 1 | **Two more from the routing wiring.** Every view called `onOpenProduct(product.id)` and ids are uuids now, so each product link would have 404'd against `/product/[slug]`. `ProductView` had a breadcrumb labelled "Shop" wired to `onOpenProduct(1)` — it opened product number one. | `lib/navigate.js` + 17 unit tests. `npm test` now runs 60 tests across money and navigation |

---

## 8.5. Open Security Items

- [ ] **ROTATE — `sb_secret_` service key.** Shared in a chat transcript on 2026-07-10. Grants full read/write to every table, bypassing RLS. Dashboard → Project Settings → API → roll the secret key, then update `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`. Until rotated, anyone with the transcript has full database access.
- [ ] **ROTATE — database password.** Also shared on 2026-07-10. Used only in-memory to run migrations (not stored in any file), but exposed. Dashboard → Settings → Database → Reset database password.

## 9. Open Questions

1. **Client sign-off on dropping Python/Render.** The spec is a client-facing document. This plan contradicts it. Get it in writing before Phase 7.
2. **PhonePe merchant onboarding** requires a registered business entity and KYC. Sandbox credentials are available immediately; production credentials are not. Start the application now — it gates Phase 7, not Phase 5.
3. **Shipping cost** is not modelled anywhere in the spec or the UI. Flat rate, or slab by pincode?
4. **Refunds** — `pg.refund.*` webhooks are handled, but no admin surface exists to *initiate* one. Out of scope for "basic features," worth confirming.
5. ~~**Supabase free tier pauses after 7 days idle.**~~ **Resolved 2026-07-09.** `GET /api/health?db=1` runs one query behind a bearer token. Point a daily cron-job.org job at it once deployed — see `docs/CRON_KEEPALIVE.md`. The endpoint exists and is tested; only the cron registration is outstanding, and it needs a public URL.

---

## 10. Sources

- [PhonePe PG — Create Payment](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/create-payment)
- [PhonePe PG — Authorization](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/authorization)
- [PhonePe PG — Order Status](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/order-status)
- [PhonePe PG — Webhook Handling](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/webhook)
- [PhonePe PG — Integration Steps](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/integration-steps)
