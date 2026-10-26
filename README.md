# SLYTH — Built in Silence. Respected Forever.

> Premium activewear and streetwear forged for riders, lifters, and rebels.

**Slyth** (`slyth_shop`) is a production-grade, full-stack e-commerce platform built with Next.js 15 App Router, React 19, Supabase (PostgreSQL + RLS), Cloudinary Media Pipeline, and PhonePe Standard Checkout (v2).

---

## ⚡ Tech Stack & Architecture

| Layer | Technologies & Tools |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router), React 19 |
| **Styling & Design System** | Tailwind CSS v4, Lucide React, Google Fonts (*Outfit*, *Cinzel*, *Cinzel Decorative*, *Metal Mania*) |
| **Database & Auth** | Supabase PostgreSQL, Row-Level Security (RLS), `@supabase/ssr`, Admin Audit Log |
| **Payments** | PhonePe PG Standard Checkout (v2), Server-Side Order Settlement & Webhooks |
| **Media & CDN** | Cloudinary Media API with server-side compression, incoming transformations, and dynamic breakpoint URLs |
| **State Management** | React Context (`useCart`, `useWishlist`, `useUI`) with `localStorage` persistence |
| **Testing** | Node test runner with 160+ automated unit assertions (`lib/__tests__/`) |

---

## 🚀 Key Features

### 🛒 Customer Storefront
- **Dynamic Catalog & Filtering**: Real-time filtering by category, collection drops, sizes, colors, and prices.
- **Dynamic Category Routing**: Real-time category synchronization across the desktop Shop dropdown, mobile menu, and filter pills. Invalid or deleted category URLs automatically redirect back to `/shop`.
- **Cart & Slide Drawer**: Local storage backed cart with real-time subtotal, GST (5%), shipping thresholds, and coupon validation.
- **Bundle Builder & Comparison**: Interactive modal to build custom 3-piece kits and compare apparel specifications side by side.
- **Wishlist & Tracking**: Instant item bookmarking and parcel tracking lookup.
- **SEO & Meta**: Complete JSON-LD structured schema (`Store`), OpenGraph, Twitter Cards, and canonical URL handling.

### 🛡️ Secure Checkout & Payments (PhonePe v2)
- **Integer Paise Arithmetic**: All financial calculations use integer paise (`189900` = ₹1,899.00), preventing IEEE-754 floating-point rounding exploits.
- **Server-Side Trust Boundary**: Product prices, coupons, shipping, and taxes are strictly recalculated on the server. The client cannot manipulate order amounts.
- **Idempotent Settlement**: Prevents duplicate credits, double orders, or state replay attacks.
- **Constant-Time Webhook Auth**: PhonePe webhook callbacks are verified via constant-time comparison of `SHA256(username:password)`.

### ⚡ Cloudinary Free-Tier Optimization
- **Incoming Transformations**: Images are auto-compressed (`1600x1600` max limit, `quality: 'auto:good'`, `fetch_format: 'auto'`) on upload to minimize stored media storage.
- **Client & Server Guardrails**: 4MB strict client/server file caps prevent serverless payload crashes.
- **Fixed Responsive Breakpoints**: `getOptimizedCloudinaryUrl` injects 3 standardized breakpoints (`thumb` 300x300, `card` 700w, `detail` 1400w) into Cloudinary URLs.
- **Orphan Asset Cleanup**: Replacing or deleting product images in the admin panel automatically deletes old images from Cloudinary storage.

### 🎛️ Admin Dashboard (`/admin`)
- **Zero-Trust Access Gate**: Validates session cryptographically and confirms `profiles.is_admin === true` directly via database state.
- **Product Management**: Multi-image Cloudinary uploaders, size variant stock matrices, and active status toggles.
- **Dynamic Category Manager**: Admin can add custom categories and delete 0-product categories with single-click confirmation. Categories with active products are locked and protected.
- **Coupon Management**: Percentage or fixed rupee discounts with minimum order thresholds and usage expiration.
- **Order Fulfillment**: Track payment state, mark orders fulfilled, and view real-time audit logs.
- **Subdomain Isolation**: Optional `ADMIN_HOST` isolation (e.g. `admin.slyth.shop`).

---

## 📁 Repository Structure

```text
slyth_shop/
├── app/
│   ├── (shop)/                  # Customer-facing storefront routes
│   │   ├── collections/         # Catalog drops & seasonal uniforms
│   │   ├── product/[slug]/      # Dynamic SEO-optimized product pages
│   │   ├── shop/                # Filterable catalog with dynamic routes
│   │   ├── track/               # Order shipment tracking
│   │   └── layout.js            # Storefront shell (Navbar, Announcement, Footer)
│   ├── admin/                   # Admin dashboard (Products, Orders, Coupons)
│   ├── api/                     # Backend API handlers (Upload, Webhook, Orders)
│   └── layout.js                # Root HTML, fonts, and metadata
├── components/
│   ├── admin/                   # CategorySelector, ProductForm, ImageUploader
│   ├── layout/                  # Chrome, Navbar, Footer
│   ├── ui/                      # Price, Loaders, Modals
│   └── ShopView.jsx             # Filterable product catalog view
├── lib/
│   ├── __tests__/               # Automated unit test suite
│   ├── admin.js                 # requireAdmin() authorization gate & audit logger
│   ├── categories.js            # Dynamic category configuration & product counters
│   ├── cloudinary.js            # Cloudinary server SDK & asset cleanup
│   ├── cloudinary-url.js        # Responsive breakpoint URL generator
│   ├── money.js                 # Integer paise money arithmetic
│   ├── orders.js                # Order creation & server-side recalculation
│   ├── payments.js              # PhonePe PG v2 API integration
│   ├── settlement.js            # Idempotent order settlement logic
│   └── shipping.js              # GST, gift wrap, and free-shipping math
├── supabase/
│   └── migrations/              # SQL schema, RLS policies, seeds, and indexes
└── utils/                       # Price and date formatting helpers
```

---

## 🛠️ Getting Started

### 1. Prerequisites
- **Node.js**: v18.18 or higher (Node 20+ recommended)
- **Supabase Account**: PostgreSQL database with service role credentials
- **Cloudinary Account**: Cloud name, API key, and API secret
- **PhonePe Merchant / Sandbox Account**: Client ID, Client Secret, and Webhook credentials

### 2. Installation
```bash
git clone https://github.com/ferbisbuildin/slyth_shop.git
cd slyth_shop
npm install
```

### 3. Environment Configuration
Create a `.env.local` file in the project root:

```bash
cp .env.local.example .env.local
```

Fill in your configuration variables:

```ini
# Supabase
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

# Application URL
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Cron Security Secret
CRON_SECRET=generate-a-secure-random-token
```

### 4. Database Setup
Run the SQL migration scripts in order from `supabase/migrations/` inside your Supabase SQL Editor:
1. `0001_initial_schema.sql` — Products, variants, orders, order items
2. `0002_rls_policies.sql` — Row level security for storefront and orders
3. `0003_seed_catalog.sql` — Initial apparel catalog and drop tags
4. `0004_coupons.sql` — Promotional coupon validation
5. `0005_order_settlement.sql` — Payment transactions and idempotency constraints
6. `0006_profiles_and_admin.sql` — Profiles, `is_admin` flag, and audit log

### 5. Running the Application
```bash
# Start development server
npm run dev

# Run full automated test suite (160+ assertions)
npm test

# Build for production
npm run build

# Start production server
npm run start
```

Open [http://localhost:3000](http://localhost:3000) to view the storefront.

---

## 🧪 Testing Suite

The repository includes comprehensive unit testing with zero external test runners:

```bash
npm test
```

Tested domains:
- **`money.test.mjs`**: Integer paise conversion, IEEE-754 prevention, discounts, lakh/crore formatting.
- **`navigate.test.mjs`**: Route generation, search parameters, slugification.
- **`phonepe.test.mjs`**: OAuth token caching, payment creation, SHA256 webhook authorization digest verification.
- **`rate-limit.test.mjs`**: Window isolation, rate limit enforcement, and resets.
- **`shipping.test.mjs`**: Free shipping thresholds, GST calculation, gift wrap fees.
- **`settle.test.mjs`**: Payment state settlement transitions and idempotency protections.
- **`cloudinary-url.test.mjs`**: Responsive breakpoint transformations and public ID extraction.

---

## 🔒 Security Practices

- **Zero-Trust Admin Authorization**: Calls to server actions strictly execute `await requireAdmin()`, querying `public.profiles` via service role to ensure admin status is tamper-proof.
- **Secret Isolation**: `CLOUDINARY_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and `PHONEPE_CLIENT_SECRET` are strictly server-only and never exposed to the client.
- **Input Sanitization**: File uploads inspect both MIME types and binary magic bytes (`FF D8 FF`, `89 50 4E 47`, `52 49 46 46`).

---

## ⚖️ License & Brand

All rights reserved © 2026 **SLYTH**. Built for the unusuals.
Brand name is strictly spelled **Slyth** (`slyth`).
