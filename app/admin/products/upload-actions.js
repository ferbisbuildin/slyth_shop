'use server';

import { requireAdmin, audit, AdminAuthError } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { validateImageUpload, ImageError, MAX_IMAGE_BYTES } from '@/lib/image-upload';
import { rateLimitAction } from '@/lib/rate-limit';

/**
 * Product image upload.
 *
 * Kept apart from actions.js so the product CRUD file stays about products;
 * a 'use server' module may export nothing but async actions, so the limits and
 * the sniffing live in lib/image-upload.js and are imported here.
 *
 * The upload runs server-side with the service-role key rather than from the
 * browser with the user's own token. Two reasons: the file is validated by its
 * bytes before it is written anywhere, and the storage policies in migration
 * 0010 stay a second line of defence rather than the only one.
 */

const BUCKET = 'product-images';

export async function uploadProductImage(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    if (err instanceof AdminAuthError) return { error: err.message };
    throw err;
  }

  // Each accepted upload writes up to 5 MB into the bucket, so an unthrottled
  // loop here is a storage bill as well as a nuisance.
  const limited = rateLimitAction(admin.id, { name: 'image.upload', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  const file = formData.get('file');
  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    return { error: 'Choose an image to upload.' };
  }

  // Refuse on the declared size before reading the body into memory. A 2 GB
  // upload should not be buffered just to be rejected afterwards.
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: `That image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The limit is 5 MB.` };
  }

  const productId = String(formData.get('productId') ?? '').trim() || null;

  let buffer;
  try {
    buffer = new Uint8Array(await file.arrayBuffer());
  } catch (err) {
    console.error('[uploadProductImage.read]', err?.message ?? err);
    return { error: 'Could not read that file.' };
  }

  let plan;
  try {
    // Content type comes from the bytes. `file.type` is whatever the browser
    // was told and is never consulted.
    plan = validateImageUpload({ bytes: buffer, size: buffer.byteLength, productId });
  } catch (err) {
    if (err instanceof ImageError) return { error: err.message };
    throw err;
  }

  const supabase = createServiceClient();

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(plan.path, buffer, {
    contentType: plan.contentType,
    // The path carries a timestamp and a random suffix, so an upsert would only
    // ever mask a bug. Fail loudly instead.
    upsert: false,
    cacheControl: '31536000',
  });

  if (uploadError) {
    console.error('[uploadProductImage.upload]', uploadError.message);
    if (/bucket not found/i.test(uploadError.message)) {
      return {
        error:
          'The product-images bucket does not exist yet. Run the migration in ' +
          'supabase/migrations/0010_product_images_storage.sql.',
      };
    }
    return { error: 'Could not upload that image. Please try again.' };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(plan.path);

  await audit(admin, 'product.image.upload', {
    targetType: 'product',
    targetId: productId,
    detail: { path: plan.path, contentType: plan.contentType, bytes: buffer.byteLength },
  });

  return { ok: true, url: publicUrl, path: plan.path };
}
