-- Product image storage.
--
-- Until now `products.image_url` held a path into /public, which meant adding a
-- product required a code deploy. This bucket lets an admin upload from the
-- browser and keeps the storefront serving a plain public URL.
--
-- Threat model, in the order it matters:
--
--   1. Anyone may READ. Product images are on a public shop page; putting them
--      behind signed URLs would buy nothing and cost the CDN cache.
--   2. Only an admin may WRITE. Uploads are performed server-side with the
--      service-role key after requireAdmin(), so the policies below are the
--      second line rather than the first -- but a bucket that is writable by
--      `authenticated` is a free file host for anyone who registers, and that
--      is exactly the kind of thing found later by someone else.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB. Larger than any sensible product photo, small enough that a
           -- mistake is not a bandwidth incident.
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies live on storage.objects, which already has RLS enabled by
-- Supabase. Dropped first so this migration can be re-run.
drop policy if exists "product images are publicly readable" on storage.objects;
drop policy if exists "admins upload product images"        on storage.objects;
drop policy if exists "admins replace product images"       on storage.objects;
drop policy if exists "admins delete product images"        on storage.objects;

create policy "product images are publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

-- is_admin() is the function from migration 0006: it reads public.profiles,
-- where is_admin cannot be written by the user themselves (the UPDATE grant
-- there is column-scoped to full_name).
create policy "admins upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and is_admin((select auth.uid())));

create policy "admins replace product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and is_admin((select auth.uid())))
  with check (bucket_id = 'product-images' and is_admin((select auth.uid())));

create policy "admins delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and is_admin((select auth.uid())));
