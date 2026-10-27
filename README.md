# SLYTH — Engineering Architecture & Production E-Commerce Platform

[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.2-blue?style=flat&logo=react)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3ECF8E?style=flat&logo=supabase)](https://supabase.com/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4.3-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![PhonePe PG](https://img.shields.io/badge/PhonePe-PG%20Standard%20v2-5f259f?style=flat)](https://www.phonepe.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media%20Pipeline-3448C5?style=flat&logo=cloudinary)](https://cloudinary.com/)
[![Tests](https://img.shields.io/badge/Tests-164%20Passing-brightgreen?style=flat)](lib/__tests__/)

> **Live Product Summary**: **Slyth** (`slyth_shop`) is an end-to-end, high-performance apparel e-commerce platform engineered for riders, lifters, and rebels. Built from the ground up to solve real-world e-commerce scaling challenges: floating-point payment vulnerabilities, inventory overselling races, serverless payload crashes, and media cost optimization.

---

## 📑 Table of Contents
- [Architecture & High-Level Design](#-architecture--high-level-design)
- [Core Engineering Highlights (Resume Showcase)](#-core-engineering-highlights-resume-showcase)
  - [1. Financial Integrity & Payment Gateway (PhonePe v2)](#1-financial-integrity--payment-gateway-phonepe-v2)
  - [2. High-Concurrency Inventory & PL/pgSQL Stored Procedures](#2-high-concurrency-inventory--plpgsql-stored-procedures)
  - [3. Cloudinary Cost & Performance Pipeline](#3-cloudinary-cost--performance-pipeline)
  - [4. Zero-Trust Security & Subdomain RBAC](#4-zero-trust-security--subdomain-rbac)
  - [5. Dynamic Live Category Engine & Route Normalization](#5-dynamic-live-category-engine--route-normalization)
- [Interactive Storefront Capabilities](#-interactive-storefront-capabilities)
- [Admin Operations Dashboard](#-admin-operations-dashboard)
- [Complete Database Migrations Roadmap (0001–0009)](#-complete-database-migrations-roadmap-00010009)
- [Comprehensive Test Suite](#-comprehensive-test-suite)
- [Repository Structure](#-repository-structure)
- [Getting Started & Local Setup](#-getting-started--local-setup)
- [Production Verification & Metrics](#-production-verification--metrics)

---

## 🏛️ Architecture & High-Level Design

```mermaid
flowchart TD
    subgraph Client ["Client Layer (React 19 / Next.js)"]
        UI[Storefront UI & Cart Drawer]
        Filters[Dynamic Catalog & Category Filters]
        AdminUI[Admin Dashboard / Category Manager]
    end

    subgraph Edge ["Edge & Next.js Server (App Router)"]
        MW[Edge Middleware: Subdomain & Auth Isolation]
        RSC[Server Components & Dynamic Layouts]
        SA[Server Actions: Zero-Trust requireAdmin]
        APIRoutes[Route Handlers: Upload, Webhook, Health]
    end

    subgraph DB ["Database Layer (Supabase PostgreSQL)"]
        Tables[(Products, Variants, Orders, Coupons, Profiles)]
        AuditLog[(admin_audit_log - Append Only)]
        RPC["Atomic PL/pgSQL Stored Procedures:
        • create_order
        • cancel_order
        • restock_order
        • expire_stale_orders"]
    end

    subgraph External ["External Infrastructure Services"]
        PhonePe["PhonePe Payment Gateway (v2)
        • OAuth Token Cache
        • Constant-Time SHA256 Webhook"]
        Cloudinary["Cloudinary CDN
        • Incoming Transform Compression
        • Breakpoint Generation
        • Orphan Cleanup"]
    end

    UI -->|Browse & Filter| RSC
    Filters -->|Dynamic Navigation| RSC
    AdminUI -->|Privileged Mutations| SA
    RSC -->|Live Category & Catalog Queries| Tables
    SA -->|RPC Call & Audit Trail| RPC
    SA -->|Record Mutation Audit| AuditLog
    APIRoutes -->|MIME / Magic-Byte Validation| Cloudinary
    UI -->|Initiate Checkout| APIRoutes
    APIRoutes -->|Atomic Reservation| RPC
    APIRoutes -->|PG Checkout v2| PhonePe
    PhonePe -->|Webhook Callback| APIRoutes
    APIRoutes -->|Idempotent Settlement| RPC
```

---

## 💡 Core Engineering Highlights (Resume Showcase)

### 1. Financial Integrity & Payment Gateway (PhonePe v2)
* **Zero Client Trust Boundary**: The client cart amount is completely discarded at checkout. The server fetches current product base prices, validates coupons against usage limits, calculates 5% GST integer taxes, and verifies shipping thresholds.
* **Integer Paise Arithmetic**: All financial math across the codebase operates purely in 64-bit integer paise (`189900` = ₹1,899.00). Eliminates IEEE-754 floating-point truncation bugs (e.g., `19.99 * 100 = 1998.9999999999998`).
* **Idempotent Order Settlement**: Handled via `lib/settlement.js`. Transitions follow strict state machine rules (`CREATED` → `PAID` / `FAILED` / `EXPIRED`). A duplicate webhook or replay attack returns the existing state without double-crediting inventory or orders.
* **Constant-Time Webhook Verification**: PhonePe webhook callbacks are authenticated by computing `SHA256(username:password)` and evaluating the Authorization header using `crypto.timingSafeEqual` to prevent timing attacks.

### 2. High-Concurrency Inventory & PL/pgSQL Stored Procedures
To ensure inventory is never oversold during high-volume apparel drops:
* **Atomic Reservation (`create_order`)**: Decrements variant stock directly inside PostgreSQL with a guarded `WHERE stock_qty >= qty` clause. If any item in the order has insufficient stock, the entire transaction rolls back cleanly.
* **Atomic Order Cancellation (`cancel_order`)**: Locks order rows (`FOR UPDATE`) and restocks variant quantities in the same atomic block, preventing double-cancellation races.
* **Idempotent Restocking (`restock_order`)**: Uses an explicit `restocked_at` timestamp check (`WHERE restocked_at IS NULL`) so concurrent webhook retries or status polling cannot invent phantom stock.
* **Stale Checkout Sweeper (`expire_stale_orders`)**: Automated cleanup for abandoned PhonePe checkout sessions with `FOR UPDATE SKIP LOCKED` concurrency protection, ensuring multiple background cron workers never collide.

### 3. Cloudinary Cost & Performance Pipeline
Optimized specifically for high-throughput media handling on Cloudinary's free tier:
* **Incoming Transformations**: Images uploaded via admin are automatically downsampled and compressed (`width: 1600, height: 1600, crop: 'limit', quality: 'auto:good', fetch_format: 'auto'`) *before* Cloudinary writes to disk, slashing media storage consumption.
* **Serverless 4MB Guardrails**: Pre-upload client checks and server stream limits prevent payload crashes against Vercel's 4.5MB serverless body limit.
* **Magic-Byte Binary Validation**: Uploads are checked against binary file signatures (`FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `52 49 46 46` for WebP), preventing malicious file extension spoofing.
* **Fixed Responsive Breakpoints**: `getOptimizedCloudinaryUrl` generates 3 deterministic breakpoints (`thumb` 300x300, `card` 700w, `detail` 1400w) rather than random widths, maximizing Cloudinary CDN cache hit ratios.
* **Automated Orphan Asset Cleanup**: Whenever an admin updates or deletes a product, orphaned Cloudinary assets are automatically destroyed via `deleteCloudinaryImage`.

### 4. Zero-Trust Security & Subdomain RBAC
* **Dual-Layer Authorization**:
  1. *Edge Middleware*: Inspects JWT session cookies and redirects non-authenticated traffic before touching server infrastructure.
  2. *Server Action Guard (`requireAdmin()`)*: Queries `public.profiles` via Supabase service-role client to cryptographically verify `is_admin === true` directly from database state, making client cookie tampering impossible.
* **Subdomain Isolation (`ADMIN_HOST`)**: Supports binding admin routes exclusively to a dedicated host (e.g. `admin.slyth.shop`). Visiting `/admin` on the public storefront domain returns an explicit 404.
* **Append-Only Audit Logging (`admin_audit_log`)**: Every mutation (price edits, category adjustments, banner changes, media uploads, order fulfillment) records actor ID, actor email, target entity, and timestamp.

### 5. Dynamic Live Category Engine & Route Normalization
* **Real-Time Database Sync**: Eliminates static build freeze by utilizing React's per-request `cache()` deduplication. Additions and deletions in the admin panel propagate instantly to the storefront navigation.
* **0-Product Deletion Protection**: Categories with active products are locked and protected. Only categories with 0 assigned products can be deleted.
* **Deleted Route Normalization**: If a user navigates to a deleted category URL (e.g., `/shop?category=Pants`), the server immediately triggers `redirect('/shop')`, eliminating 404s and dead filter states for both customers and search engine crawlers.

---

## 🛍️ Interactive Storefront Capabilities

* **Multi-Facet Catalog Filtering**: Instant filtering by category, collection drop, apparel size (`XS` to `XL`), color palette, price slider, and in-stock toggles.
* **Dynamic Search Overlay**: Real-time fuzzy product search with instant results and popular drop tags.
* **3-Piece Bundle Builder**: Interactive modal allowing users to construct customized activewear kits (Tee + Hoodie + Accessory) with automated bundle pricing.
* **Apparel Comparison Tool**: Side-by-side comparison modal evaluating GSM fabric weight, silhouette fit, material composition, and care details.
* **Slide-Out Cart Drawer**: Persistent local shopping bag displaying live progress towards the **₹999 Free Shipping** threshold.
* **Order Tracking Portal**: Self-service tracking interface resolving merchant order IDs and status indicators.

---

## 🎛️ Admin Operations Dashboard

* **Product Catalog Studio**: Full CRUD interface for apparel items with variant inventory grids, badge toggles (*New Arrival*, *Trending*, *Limited*), and Cloudinary multi-image uploaders.
* **Interactive Category Manager**: Real-time counter of products per category, single-click deletion for unused categories, and custom category creation.
* **Promotional Coupon Management**: Create percentage or fixed rupee discount vouchers with minimum spend requirements and expiration dates.
* **Order Fulfillment Center**: Monitor customer orders, track PhonePe payment IDs, inspect shipping addresses, and toggle order fulfillment status.
* **Announcement Banner Controller**: Audited system to update sitewide promotional marquee text, countdown timers, and target collection links.

---

## 🗄️ Complete Database Migrations Roadmap (0001–0009)

The database schema is fully managed via SQL migrations located in `supabase/migrations/`:

| Migration | Scope & Functionality |
| :--- | :--- |
| **`0001_initial_schema.sql`** | Core schema: `products`, `variants`, `orders`, `order_items`, `order_status` ENUM, and indexes. |
| **`0002_rls_policies.sql`** | Row Level Security: public read on products, user-isolated order access. |
| **`0003_seed_catalog.sql`** | Seed data for initial Slyth drops (*Drop 01*, *Drop 02*, *Limited Edition*). |
| **`0004_role_grants.sql`** | Explicit permission grants for `anon`, `authenticated`, and `service_role`. |
| **`0005_create_order_fn.sql`** | Atomic `create_order` PL/pgSQL function with stock reservation checks. |
| **`0006_profiles_and_admin.sql`** | `profiles` table with `is_admin` capability flag and append-only `admin_audit_log`. |
| **`0007_cancel_order_fn.sql`** | Atomic `cancel_order` PL/pgSQL function returning inventory to variants safely. |
| **`0008_restock_and_user_link.sql`** | Adds `orders.restocked_at`, `orders.user_id` linkage, and `restock_order` procedure. |
| **`0009_fix_expire_stale_race.sql`** | Upgrades `expire_stale_orders` with `FOR UPDATE SKIP LOCKED` concurrency protection. |

> **Verification**: All 9 migrations (0001 through 0009) have been executed, verified, and active in the production Supabase database.

---

## 🧪 Comprehensive Test Suite

The project includes an in-depth, dependency-free automated test suite validating all core domain logic:

```bash
npm test
```

### 164 Unit Tests Across 7 Test Suites (0 Failures):
1. **`money.test.mjs`** (43 tests): IEEE-754 precision trap prevention, paise round-trips, Indian lakh/crore formatting, discount clamping, and order total constraints.
2. **`navigate.test.mjs`** (17 tests): Route resolver, shop query parameters, and slug generation.
3. **`phonepe.test.mjs`** (50 tests): OAuth token memory caching with 60s skew window, PG checkout v2 payload structure, constant-time SHA256 digest authentication, and webhook replay prevention.
4. **`rate-limit.test.mjs`** (9 tests): Fixed-window rate limiting, bucket resets, and IP isolation.
5. **`shipping.test.mjs`** (14 tests): Free shipping thresholds, 5% GST integer calculations, and gift-wrap charges.
6. **`settle.test.mjs`** (17 tests): State machine transitions, amount verification, off-by-one paisa rejection, and refund idempotency.
7. **`cloudinary-url.test.mjs`** (14 tests): Breakpoint URL injection (`thumb`, `card`, `detail`) and public ID extraction.

---

## 📂 Repository Structure

```text
slyth_shop/
├── app/
│   ├── (shop)/                       # Public storefront routes
│   │   ├── collections/              # Catalog drop collections
│   │   ├── product/[slug]/           # Dynamic SEO-optimized product pages
│   │   ├── shop/                     # Dynamic catalog with category URL validation
│   │   ├── track/                    # Shipment order tracking
│   │   ├── wishlist/                 # Saved items view
│   │   ├── page.js                   # High-conversion homepage
│   │   └── layout.js                 # Dynamic storefront shell with fresh categories
│   ├── admin/                        # Admin dashboard (Products, Orders, Coupons)
│   ├── api/
│   │   ├── admin/upload/route.js     # Protected Cloudinary upload with magic-byte check
│   │   ├── payments/webhook/route.js # Constant-time SHA256 PhonePe callback receiver
│   │   └── orders/route.js           # Server-side recalculated checkout initiation
│   ├── globals.css                   # Tailwind CSS v4 design tokens
│   └── layout.js                     # Root HTML, Google Fonts, and JSON-LD schema
├── components/
│   ├── admin/                        # CategorySelector, ProductForm, ImageUploader
│   ├── layout/                       # Chrome, Navbar (dynamic dropdowns), Footer
│   ├── ui/                           # Price, SnakeSkullLoader, Modals
│   ├── HomeView.jsx                  # Hero showcase & interactive club navigators
│   └── ShopView.jsx                  # Multi-facet filterable catalog view
├── lib/
│   ├── __tests__/                    # Automated unit test suite (164 assertions)
│   ├── admin.js                      # requireAdmin() authorization gate & audit logger
│   ├── categories.js                 # Dynamic category configuration & product counters
│   ├── cloudinary.js                 # Cloudinary server SDK & asset cleanup
│   ├── cloudinary-url.js             # Responsive breakpoint URL generator
│   ├── money.js                      # Integer paise money arithmetic
│   ├── orders.js                     # Order creation & server-side recalculation
│   ├── payments.js                   # PhonePe PG v2 API integration
│   ├── settlement.js                 # Idempotent order settlement logic
│   └── shipping.js                   # GST, gift wrap, and free-shipping math
├── supabase/
│   └── migrations/                   # 0001–0009 SQL schemas, RLS, & PL/pgSQL procedures
└── utils/                            # Currency formatting & date helpers
```

---

## 🚀 Getting Started & Local Setup

### 1. Clone & Install
```bash
git clone https://github.com/ferbisbuildin/slyth_shop.git
cd slyth_shop
npm install
```

### 2. Configure Environment (`.env.local`)
Copy the example file and populate credentials:
```bash
cp .env.local.example .env.local
```

Key variables required:
```ini
# Supabase PostgreSQL
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# PhonePe PG (v2 Standard Checkout)
PHONEPE_CLIENT_ID=your-client-id
PHONEPE_CLIENT_SECRET=your-client-secret
PHONEPE_CLIENT_VERSION=1
PHONEPE_ENV=SANDBOX # or PRODUCTION
PHONEPE_WEBHOOK_USERNAME=your-webhook-user
PHONEPE_WEBHOOK_PASSWORD=your-webhook-password

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Public Origin
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. Run Development Server
```bash
npm run dev
```
Storefront runs at `http://localhost:3000`. Admin dashboard accessible at `http://localhost:3000/admin`.

---

## 📊 Production Verification & Metrics

* **Codebase Volume**: **18,195 lines of pure source code** across 150 files (20,280 lines total including documentation & configurations).
* **Test Coverage**: 100% passing across all 164 unit assertions.
* **Production Build**: Clean compilation on Next.js 15 App Router with full static page prerendering and dynamic server-rendered routes.

---

## ⚖️ Brand Identity

The brand name is strictly spelled **Slyth** (`slyth`).
*© 2026 Slyth. Forged for the unusuals.*
