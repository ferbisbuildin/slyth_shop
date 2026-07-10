-- Seed the catalog from the hardcoded `initialProducts` array that lived in
-- components/App.jsx. Prices there were whole rupees; here they are paise.
--
-- The original data had `stock: 'In stock' | 'Low stock'` -- a display string,
-- not a count. Reconstructed as a real quantity: 'Low stock' -> 3, so the UI
-- can derive the label from the number rather than the other way round.
--
-- `rating: 4.9` becomes rating_tenths = 49, avoiding float comparison.
--
-- Idempotent: safe to re-run. Uses ON CONFLICT on the natural keys.

insert into products
  (slug, name, description, price_paise, compare_at_paise, category, collection,
   color, badge, image_url, rating_tenths, best_seller, trending)
values
  ('snakeprint-oversized-tee', 'Snakeprint Oversized Tee',
   'Heavy cotton oversized tee with a washed finish and bold front print.',
   189900, 229900, 'Tees', 'Drop 01', 'Black', 'New Arrival',
   '/images/slyth_original.png', 49, true, true),

  ('iron-club-heavy-hoodie', 'Iron Club Heavy Hoodie',
   'Premium fleece hoodie built for cold sessions and post-training comfort.',
   349900, 389900, 'Hoodies', 'Limited Edition', 'Charcoal', 'Limited Drop',
   '/images/lifters_club.png', 50, true, false),

  ('riders-club-relaxed-tee', 'Riders Club Relaxed Tee',
   'Relaxed fit tee with a lived-in feel and a high-contrast rider print.',
   169900, 199900, 'Tees', 'Drop 02', 'Stone', 'Trending',
   '/images/riders_club.png', 48, false, true),

  ('rebels-utility-cap', 'Rebels Utility Cap',
   'Structured utility cap with a matte finish and embroidered insignia.',
   89900, 119900, 'Accessories', 'Sale Collection', 'Black', 'Sale',
   '/images/rebels_club.png', 47, false, true),

  ('core-performance-oversized-hoodie', 'Core Performance Oversized Hoodie',
   'Oversized heavyweight hoodie with a soft brushed interior.',
   379900, 429900, 'Oversized', 'Summer Collection', 'Ash', 'Best Seller',
   '/images/hero_athlete.png', 50, true, false),

  ('training-tote-bag', 'Training Tote Bag',
   'Durable carry bag with roomy compartments for daily training essentials.',
   129900, 149900, 'Accessories', 'Drop 01', 'Black', 'New Arrival',
   '/images/slyth_original.png', 46, false, false),

  ('rebel-crop-tee', 'Rebel Crop Tee',
   'Cropped silhouette with a boxy fit and soft brushed cotton.',
   159900, 179900, 'Tees', 'Limited Edition', 'Black', 'Limited',
   '/images/rebels_club.png', 48, false, true),

  ('lifter-zip-jacket', 'Lifter Zip Jacket',
   'Zip jacket with a structured collar and premium training fabric.',
   319900, 359900, 'Hoodies', 'Drop 02', 'Olive', 'Trending',
   '/images/lifters_club.png', 49, true, true),

  ('rider-bucket-hat', 'Rider Bucket Hat',
   'Lightweight bucket hat with a structured brim and subtle logo hit.',
   99900, 129900, 'Accessories', 'Sale Collection', 'Black', 'Sale',
   '/images/riders_club.png', 45, false, false)
on conflict (slug) do nothing;

-- Variants. SKU is derived from the slug and size so it is stable across
-- re-runs. Low-stock items ('Riders Club Relaxed Tee', 'Lifter Zip Jacket')
-- get 3 units; everything else 25.
insert into variants (product_id, size, sku, stock_qty)
select
  p.id,
  s.size,
  upper(replace(p.slug, '-', '_')) || '__' || upper(replace(s.size, ' ', '_')),
  case when p.slug in ('riders-club-relaxed-tee', 'lifter-zip-jacket') then 3 else 25 end
from products p
cross join lateral (
  select unnest(
    case p.slug
      when 'snakeprint-oversized-tee'          then array['S','M','L','XL']
      when 'iron-club-heavy-hoodie'            then array['M','L','XL']
      when 'riders-club-relaxed-tee'           then array['S','M','L','XL']
      when 'rebels-utility-cap'                then array['One size']
      when 'core-performance-oversized-hoodie' then array['M','L','XL']
      when 'training-tote-bag'                 then array['One size']
      when 'rebel-crop-tee'                    then array['XS','S','M']
      when 'lifter-zip-jacket'                 then array['M','L','XL']
      when 'rider-bucket-hat'                  then array['One size']
    end
  ) as size
) s
on conflict (product_id, size) do nothing;

-- Coupons referenced by the existing CheckoutView UI.
insert into coupons (code, type, value, min_order_paise) values
  ('SLYTH10',  'PERCENT', 10, 0),
  ('FREESHIP', 'FIXED',  9900, 99900)
on conflict (code) do nothing;
