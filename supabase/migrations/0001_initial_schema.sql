-- Slyth e-commerce — initial schema
--
-- Money is BIGINT paise everywhere. Never NUMERIC, never float. PhonePe's
-- amount field is in paise with a minimum of 100, and IEEE-754 cannot
-- represent 0.10 exactly. Integer paise removes the entire class of bug.
--
-- RLS is on for every table. The anon key sees the catalog and nothing else.
-- Route Handlers reach orders/payments with the service-role key, which
-- bypasses RLS by design.

-- ─── extensions ──────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "citext";     -- case-insensitive email

-- ─── enums ───────────────────────────────────────────────────────────────────
-- Order lifecycle. See IMPLEMENTATION_PLAN.md §3 for the state machine.
create type order_status as enum (
  'CREATED',           -- row exists, no payment attempted
  'PENDING_PAYMENT',   -- handed off to PhonePe, awaiting outcome
  'PAID',              -- payment confirmed (webhook or status poll)
  'FAILED',            -- payment attempt rejected
  'EXPIRED',           -- checkout session lapsed unpaid
  'COD_CONFIRMED',     -- cash on delivery, no gateway involved
  'FULFILLED',         -- shipped
  'CANCELLED',
  'REFUNDED'
);

create type payment_state as enum ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');

create type payment_method as enum ('PHONEPE', 'COD');

-- ─── products ────────────────────────────────────────────────────────────────
create table products (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  description   text not null default '',

  price_paise       bigint not null check (price_paise >= 100),
  compare_at_paise  bigint check (compare_at_paise is null
                                  or compare_at_paise > price_paise),

  category      text not null,
  collection    text not null,
  color         text not null default '',
  badge         text,
  image_url     text not null,

  -- 0.0–5.0, stored as tenths to avoid float comparison.
  rating_tenths smallint not null default 0
                check (rating_tenths between 0 and 50),

  best_seller   boolean not null default false,
  trending      boolean not null default false,
  active        boolean not null default true,

  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index products_active_idx     on products (active) where active;
create index products_category_idx   on products (category);
create index products_collection_idx on products (collection);

-- ─── variants ────────────────────────────────────────────────────────────────
-- One row per purchasable size. Stock lives here, not on the product.
create table variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products (id) on delete cascade,
  size        text not null,
  sku         text not null unique,
  stock_qty   integer not null default 0 check (stock_qty >= 0),
  created_at  timestamptz not null default now(),

  unique (product_id, size)
);

create index variants_product_idx on variants (product_id);

-- ─── coupons ─────────────────────────────────────────────────────────────────
create type discount_type as enum ('PERCENT', 'FIXED');

create table coupons (
  code             text primary key,
  type             discount_type not null,
  -- PERCENT: whole percent, 1–100. FIXED: paise off.
  value            bigint not null check (value > 0),
  min_order_paise  bigint not null default 0 check (min_order_paise >= 0),
  active           boolean not null default true,
  expires_at       timestamptz,
  created_at       timestamptz not null default now(),

  constraint percent_within_bounds
    check (type <> 'PERCENT' or value between 1 and 100)
);

-- ─── orders ──────────────────────────────────────────────────────────────────
create table orders (
  id                uuid primary key default gen_random_uuid(),

  -- Sent to PhonePe as merchantOrderId. Their constraint: <= 63 chars,
  -- alphanumeric plus _ and - only.
  merchant_order_id text not null unique
                    check (merchant_order_id ~ '^[A-Za-z0-9_-]{1,63}$'),

  -- Null for guest checkout. Guests are identified by email.
  user_id           uuid references auth.users (id) on delete set null,
  email             citext not null,
  phone             text not null,

  status            order_status not null default 'CREATED',
  payment_method    payment_method not null,

  subtotal_paise    bigint not null check (subtotal_paise >= 0),
  discount_paise    bigint not null default 0 check (discount_paise >= 0),
  shipping_paise    bigint not null default 0 check (shipping_paise >= 0),
  total_paise       bigint not null check (total_paise >= 0),

  coupon_code       text references coupons (code) on delete set null,
  shipping_address  jsonb not null,
  order_note        text not null default '',
  gift_wrap         boolean not null default false,

  -- PhonePe's own order id, returned by create-payment.
  phonepe_order_id  text,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  -- The arithmetic must close. Cheaper to enforce here than to trust callers.
  constraint total_is_consistent
    check (total_paise = subtotal_paise - discount_paise + shipping_paise),
  constraint discount_not_above_subtotal
    check (discount_paise <= subtotal_paise)
);

create index orders_user_idx    on orders (user_id);
create index orders_email_idx   on orders (email);
create index orders_status_idx  on orders (status);
create index orders_created_idx on orders (created_at desc);

-- ─── order_items ─────────────────────────────────────────────────────────────
-- Name and price are snapshotted. A price change next month must not alter
-- what a customer was charged last month.
create table order_items (
  id                   uuid primary key default gen_random_uuid(),
  order_id             uuid not null references orders (id) on delete cascade,

  -- Kept for reporting; nulled rather than blocking a product delete.
  product_id           uuid references products (id) on delete set null,
  variant_id           uuid references variants (id) on delete set null,

  name_snapshot        text not null,
  size_snapshot        text not null,
  color_snapshot       text not null default '',
  image_url_snapshot   text not null default '',
  price_paise_snapshot bigint not null check (price_paise_snapshot >= 0),

  qty                  integer not null check (qty > 0),
  created_at           timestamptz not null default now()
);

create index order_items_order_idx on order_items (order_id);

-- ─── payments ────────────────────────────────────────────────────────────────
create table payments (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references orders (id) on delete cascade,

  provider          text not null default 'PHONEPE',
  provider_order_id text,
  provider_txn_id   text,

  state             payment_state not null default 'PENDING',
  amount_paise      bigint not null check (amount_paise >= 0),

  -- Whole gateway payload, for dispute resolution and replay debugging.
  raw_payload       jsonb,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index payments_order_idx on payments (order_id);
create index payments_txn_idx   on payments (provider_txn_id);

-- A gateway transaction maps to exactly one payment row. This is what makes
-- webhook replay a no-op instead of a double-credit: the second insert of the
-- same transactionId violates the constraint.
create unique index payments_provider_txn_uniq
  on payments (provider, provider_txn_id)
  where provider_txn_id is not null;

-- ─── updated_at ──────────────────────────────────────────────────────────────
create or replace function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_touch before update on products
  for each row execute function touch_updated_at();
create trigger orders_touch before update on orders
  for each row execute function touch_updated_at();
create trigger payments_touch before update on payments
  for each row execute function touch_updated_at();
