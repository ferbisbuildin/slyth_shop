# Keeping Supabase Awake — Free Cron Setup

**Status:** Endpoint built and verified. Cron job not yet registered (needs a deployed URL).
**Applies from:** Phase 2, once Supabase exists. Harmless before then.

---

## The problem

Supabase free-tier projects **pause after 7 consecutive days without a database request.** A paused project stops serving traffic and needs a manual click in the dashboard to restore. On a storefront that sees quiet weeks, that means the site is simply down one morning, and nobody notices until a customer complains.

The original spec solved this incidentally: a Python service on Render held persistent connections, and UptimeRobot pinged it every 10 minutes to defeat Render's own 15-minute spin-down. We dropped Render, so we dropped the accidental keepalive with it.

Cloudflare Pages and Vercel do not sleep, so **the app itself needs no pinging.** Only the database does.

---

## The endpoint

`app/api/health/route.js` serves two distinct purposes on one path.

### `GET /api/health`

Liveness. Public, no auth, touches nothing.

```json
{ "status": "ok" }
```

Use this for uptime monitoring. Hitting it a thousand times a second costs nothing.

### `GET /api/health?db=1`

Runs one trivial query (`select id from products limit 1`). That request is what resets Supabase's 7-day idle timer.

**Requires `Authorization: Bearer $CRON_SECRET`.**

| Response | Status | Meaning |
| :--- | :--- | :--- |
| `{"status":"ok","db":"reachable"}` | 200 | Database answered. Timer reset. |
| `{"status":"ok","db":"not_configured"}` | 200 | Supabase env vars absent (pre-Phase 2). |
| `{"status":"error","error":"unauthorized"}` | 401 | Bad or missing bearer token. |
| `{"status":"error","error":"CRON_SECRET is not configured"}` | 503 | Server has no secret set. Fails closed. |
| `{"status":"error","db":"unreachable"}` | 503 | Database refused. **Investigate.** |

### Why `?db=1` is authenticated

An unauthenticated endpoint that runs a database query on every request is a free amplification vector. Anyone who finds the URL can hammer it and exhaust the Supabase free-tier request quota at no cost to themselves — a denial-of-wallet attack against a $0 budget.

The plain `/api/health` is public precisely because it touches nothing.

Two properties worth noting, both verified:

- **Fails closed.** If `CRON_SECRET` is unset, empty, or whitespace, `?db=1` returns 503. An absent secret never degrades into "no auth required."
- **Header only.** The token is rejected if passed as `?secret=...`. Query strings land in access logs, browser history, and `Referer` headers; bearer tokens do not.

Comparison is constant-time (`timingSafeEqual` over SHA-256 digests of both sides), so a wrong token leaks no information about how much of it was right.

---

## Setup

### 1. Generate the secret

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put it in `.env.local` for local work, and in your host's secret store for production. It is a credential — never commit it.

```
CRON_SECRET=<the 64-char hex string>
```

### 2. Verify locally

```bash
npm run build && npx next start

curl -i localhost:3000/api/health
#   200  {"status":"ok"}

curl -i localhost:3000/api/health?db=1
#   401  unauthorized  ← correct; no token

curl -i -H "Authorization: Bearer $CRON_SECRET" \
  "localhost:3000/api/health?db=1"
#   200  {"status":"ok","db":"reachable"}
```

Note `next start`, not `next dev` — the dev server caches `process.env` from boot and will mislead you.

### 3. Register the cron job

Use [cron-job.org](https://cron-job.org) (free, unlimited jobs, supports custom headers).

| Field | Value |
| :--- | :--- |
| Title | `Slyth — keep Supabase awake` |
| URL | `https://slyth.fit/api/health?db=1` |
| Schedule | Once daily, e.g. `03:00` |
| Request method | `GET` |
| Header | `Authorization: Bearer <your CRON_SECRET>` |
| Notify on failure | **On** — to your real inbox |

**Daily is sufficient.** The idle window is 7 days; one request a day gives six days of margin against a missed run. Pinging every 10 minutes, as the old Render setup required, would waste ~4,300 database requests per week to prevent something that one request per day already prevents.

Set the failure notification. A silently broken keepalive is worse than none, because you will believe you are protected.

### 4. Confirm it ran

After the first scheduled fire, check cron-job.org's execution log for a `200` and a body of `{"status":"ok","db":"reachable"}`.

`db: "not_configured"` means the Supabase env vars are missing on the deployed host — the cron is firing but **not actually touching the database**, so the timer is not being reset. That is the failure mode most likely to go unnoticed, because the HTTP status is still 200.

---

## Alternatives

**GitHub Actions** — free on public repos, and a scheduled workflow can `curl` the endpoint with the secret from repository secrets. Fine, but GitHub deliberately delays scheduled workflows under load, and disables them entirely after 60 days of repository inactivity. That is the same class of failure we are trying to avoid.

**Vercel Cron** — clean if you deploy to Vercel; the Hobby plan permits one daily cron. Not available on Cloudflare Pages.

**Cloudflare Workers Cron Triggers** — free, reliable, and the natural fit if the site is on Cloudflare Pages. Needs a small Worker, so it is more setup than a form on cron-job.org, but there is one fewer third party in the chain.

cron-job.org is recommended purely because it is the least work and has no dependency on the deploy platform.

---

## When this stops mattering

Any Supabase paid tier removes the idle pause. If the store takes real traffic, organic requests reset the timer and this cron becomes redundant — harmless, but redundant. Leave it: traffic can stop without warning, which is exactly when the pause would bite.
