# Deploying Slyth to Vercel

**Host:** Vercel. Chosen because every API route runs on the Node runtime
(`runtime = 'nodejs'`) and uses `node:crypto`; Cloudflare Pages is edge-only and
would require rewriting them. Vercel runs Node natively and auto-redeploys on
every push to `main`.

**Before you start, do the one thing only you can do:**
[Rotate the leaked credentials](#0-rotate-credentials-first). The Supabase
service key and DB password were shared in a chat transcript. Deploying with a
compromised key ships the hole to production.

---

## 0. Rotate credentials first

1. Supabase dashboard → **Project Settings → API** → roll the **secret key**
   (`sb_secret_…`). Copy the new value; you'll paste it into Vercel below.
2. Supabase → **Settings → Database** → **Reset database password**. (Only used
   for migrations, not stored in the app, but it was exposed.)

Do this before step 3 so the value you put in Vercel is the *new* key.

---

## 1. Change the admin password

The seeded admin is `admin@slyth.fit`. Its password was set in a transcript, so
it is not secret. Change it before the site is public:

- Sign in to the deployed site at `/login` as `admin@slyth.fit`, or
- Supabase dashboard → **Authentication → Users** → reset the password.

There is exactly one admin, promoted by hand. No UI grants admin — that is by
design (`is_admin` has no client-writable path).

---

## 2. Import the project into Vercel

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository**.
2. Pick `JTiscodin/slyth_shop` (or whatever the repo is named).
3. Vercel auto-detects **Next.js**. Leave the defaults:
   - Framework preset: **Next.js**
   - Build command: `next build` (default)
   - Root directory: **`.`** — the app is at the repo root, not in a subfolder.
   - Output: default. Do **not** override.
4. Do **not** deploy yet — set the environment variables first (next step), or
   the first build will succeed but the site will show "Catalog Unavailable".

`vercel.json` already sets the region to `sin1` (Singapore, nearest to the
Supabase DB) and the daily cron. You don't configure those in the dashboard.

---

## 2b. Apply the database migrations FIRST

**Do this before deploying the code.** Supabase dashboard → **SQL Editor** → run
each file in `supabase/migrations/` in numerical order that has not been applied
yet. They are ordinary SQL; paste and run.

This is not optional housekeeping. `0008_restock_and_user_link.sql` redefines
`create_order` to take `p_user_id`, and the application calls it with that
argument. Deploying the code without running the migration means PostgREST
cannot find a matching function signature and **every checkout returns a 500**:

```
Could not find the function public.create_order(..., p_user_id) in the schema cache
```

Nothing about that failure is subtle once you see the log, but the customer just
sees "Could not place your order". 0008 also adds `restock_order` — without it,
a failed or abandoned payment never returns its stock.

To confirm the migration landed, place one COD order with gift wrap ticked. That
exercises the new signature and the `total_is_consistent` constraint together.

`0010_product_images_storage.sql` creates the `product-images` bucket that the
admin panel uploads into. Until it is applied, the image picker on
**Admin → Products → Add product** fails with "The product-images bucket does not
exist yet" — the rest of the admin panel works, so it is easy to miss until
someone tries to add a product. Confirm it landed by uploading one image on the
new-product form; the preview appears immediately if the bucket is there.

`0011_refunds.sql` adds the `refunds` table and the two functions the refund
flow needs. Without it the **Refund** panel on an order returns an error; the
rest of the order screen works.

`0012_coupon_limits.sql` and `0013_enforce_coupon_limit.sql` go together and
**0013 is the one that matters**. 0012 adds `max_redemptions` / `times_redeemed`
and 0013 redefines `create_order` to claim a redemption inside the same
transaction as the order. Applying 0012 alone leaves the usage limit
*decorative*: the counter never moves and a "first 50 customers" coupon is
unlimited in practice. 0013 also fixes a pre-existing double-restock — before
it, cancelling an order whose payment had already failed returned its stock
twice, inventing inventory.

To confirm 0013 landed, create a coupon with a usage limit of 1, place an order
with it, then try to use it again: the second checkout should refuse it.

---

## 3. Environment variables

Vercel dashboard → the project → **Settings → Environment Variables**. Add each
of these for **Production** (and Preview, if you want preview deploys to work).
Copy the values from your `.env.local`, using the **rotated** secret key.

| Variable | Notes |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The `sb_publishable_…` key. Public. |
| `SUPABASE_SERVICE_ROLE_KEY` | The **rotated** `sb_secret_…` key. **Never** prefix `NEXT_PUBLIC_`. |
| `CRON_SECRET` | Any 32-byte hex. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Vercel Cron sends this automatically to the health ping. |
| `NEXT_PUBLIC_SITE_URL` | Optional. Leave unset and Vercel's own URL is used; set it once you have a custom domain. |
| `PHONEPE_*` | Leave unset until you have merchant credentials. COD works without them; online payment is not wired yet. |

The two `NEXT_PUBLIC_` values are inlined into the browser bundle by design.
`SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` are server-only — the
`server-only` import guard fails the build if the service key ever reaches a
client component.

---

## 4. Deploy

Click **Deploy**. First build takes ~1–2 minutes. When it's up:

- `/` and `/shop` should render the catalog from Supabase (not "Catalog
  Unavailable" — if you see that, an env var is missing or wrong).
- `/admin` should redirect to `/login`; sign in as the admin to reach it.

Every later push to `main` redeploys automatically.

---

## 5. Verify the deployment

Against the live URL:

- [ ] `/shop` shows 9 products with prices
- [ ] A product page (`/product/snakeprint-oversized-tee`) loads
- [ ] Place a **COD** order end-to-end; it appears in Supabase `orders` and in `/admin/orders`
- [ ] `/admin` blocks a logged-out visitor, redirects to `/login`
- [ ] Security headers present: `curl -I https://<your-url>/` shows `X-Frame-Options: DENY`
- [ ] The cron is registered: Vercel dashboard → **Cron Jobs** lists the daily `/api/health?db=1`

---

## 6. Custom domain (optional)

Vercel dashboard → **Settings → Domains** → add your domain, follow the DNS
instructions. Then set `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` so OG images
and canonical URLs use it, and redeploy.

---

## PhonePe setup (required before online payments work)

The payment routes are built. They stay dormant until these are configured, and
checkout falls back to telling the customer to use COD if the gateway call
fails.

1. **Credentials.** Set `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`,
   `PHONEPE_CLIENT_VERSION`, and `PHONEPE_ENV` (`SANDBOX` until KYC clears,
   then `PRODUCTION`).

2. **Webhook.** In the PhonePe dashboard register:

   ```
   https://yourdomain.com/api/payments/webhook
   ```

   You invent the username and password there; set the same values as
   `PHONEPE_WEBHOOK_USERNAME` / `PHONEPE_WEBHOOK_PASSWORD`. PhonePe sends
   `SHA256("username:password")` in the Authorization header and we recompare in
   constant time. If either variable is unset the handler fails closed and
   rejects everything — it never degrades to "no auth required".

3. **`NEXT_PUBLIC_SITE_URL` must be the real origin.** It builds the
   `redirectUrl` PhonePe sends the customer back to. Pointing at localhost
   strands a customer on a dead page *after* they have paid.

Verify with a sandbox order: place one, confirm the redirect to PhonePe, pay,
and check the order reaches `PAID` and its `payments` row exists. The webhook
and the return page race deliberately — whichever lands first settles the order
and the other is a no-op.

### Recommended: stale-order sweep

`expire_stale_orders()` (migration 0008) releases stock held by checkouts that
were abandoned at the PhonePe page. Without it, an abandoned checkout keeps its
stock reserved until someone notices. Add a cron calling it, or run it from a
scheduled Supabase function.

---

## What is NOT ready for production

Be honest with the client about these:

- **Refunds.** No admin refund action. The webhook parses `pg.refund.completed`
  and acknowledges it, but nothing initiates a refund — that is done by hand in
  the PhonePe dashboard, and the order status must then be updated in the admin.
- **Transactional email.** Nothing sends an order confirmation. The confirmation
  screen and `/track` are the only places a customer sees their order
  reference, and the copy says a confirmation was emailed. Wire an email
  provider before launch or change that copy.
- **Carrier tracking.** `/track` reports our own order status honestly; there is
  no courier integration, so it shows no parcel scans.
- **A full Content-Security-Policy.** The framing/clickjacking headers are set;
  a `script-src` CSP needs Next.js nonces, a later task.

---

## Rollback

Vercel keeps every deployment. Dashboard → **Deployments** → pick a previous
one → **Promote to Production**. Instant, no rebuild.
