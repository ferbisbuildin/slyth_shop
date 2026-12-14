import 'server-only';
import { withAdmin, audit } from '@/lib/admin';
import { uploadToCloudinary, deleteFromCloudinary } from '@/lib/cloudinary';
import { rateLimit } from '@/lib/rate-limit';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4MB limit (prevents Vercel 4.5MB payload limit crash)

/**
 * Validates image buffer magic bytes to ensure file contents truly match
 * expected image formats and reject SVGs, HTML, or polyglot executables.
 */
function isValidImageBuffer(buffer) {
  if (!buffer || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  const isJpeg = buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
  if (isJpeg) return true;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4E &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0D &&
    buffer[5] === 0x0A &&
    buffer[6] === 0x1A &&
    buffer[7] === 0x0A;
  if (isPng) return true;

  // WebP: RIFF .... WEBP
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if (isWebp) return true;

  // AVIF: ....ftyp followed by avif/avis/mif1
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (['avif', 'avis', 'mif1', 'msf1'].includes(brand)) {
      return true;
    }
  }

  return false;
}

export const POST = withAdmin(async (request, { admin }) => {
  // Cap upload rate to 30 requests per minute per IP
  const limited = await rateLimit(request, { name: 'admin-upload', limit: 30, windowMs: 60_000 });
  if (limited) return limited;

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return Response.json({ error: 'No image file provided.' }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return Response.json(
        { error: 'Invalid file type. Please upload a JPEG, PNG, WebP, or AVIF image.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return Response.json(
        { error: 'Image size exceeds maximum limit of 4MB.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Deep inspect file header magic bytes
    if (!isValidImageBuffer(buffer)) {
      return Response.json(
        { error: 'Invalid image contents. File signature does not match a valid JPEG, PNG, WebP, or AVIF image.' },
        { status: 400 }
      );
    }

    // Sanitize folder: must be within slyth_shop namespace and contain no directory traversal
    let folder = String(formData.get('folder') || 'slyth_shop/products').trim();
    if (!folder.startsWith('slyth_shop') || folder.includes('..') || !/^[a-zA-Z0-9_\-\/]+$/.test(folder)) {
      folder = 'slyth_shop/products';
    }

    const uploadResult = await uploadToCloudinary(buffer, { folder });

    await audit(admin, 'media.upload', {
      targetType: 'cloudinary_image',
      targetId: uploadResult.publicId,
      detail: {
        width: uploadResult.width,
        height: uploadResult.height,
        format: uploadResult.format,
        bytes: uploadResult.bytes,
      },
    });

    return Response.json({
      ok: true,
      url: uploadResult.secureUrl,
      publicId: uploadResult.publicId,
      width: uploadResult.width,
      height: uploadResult.height,
      format: uploadResult.format,
      bytes: uploadResult.bytes,
    });
  } catch (err) {
    console.error('[API Admin Upload Error]:', err);
    return Response.json(
      { error: err.message || 'Image upload failed. Please try again.' },
      { status: 500 }
    );
  }
});

export const DELETE = withAdmin(async (request, { admin }) => {
  try {
    const body = await request.json();
    const publicId = String(body.publicId || '').trim();

    if (!publicId) {
      return Response.json({ error: 'Missing publicId for deletion.' }, { status: 400 });
    }

    // Guard: only allow deleting assets strictly within the slyth_shop/ namespace
    if (!publicId.startsWith('slyth_shop/') || publicId.includes('..') || !/^[a-zA-Z0-9_\-\/]+$/.test(publicId)) {
      return Response.json(
        { error: 'Invalid publicId. Deletion is restricted to slyth_shop assets.' },
        { status: 400 }
      );
    }

    const result = await deleteFromCloudinary(publicId);

    if (result.ok) {
      await audit(admin, 'media.delete', {
        targetType: 'cloudinary_image',
        targetId: publicId,
      });
      return Response.json({ ok: true });
    }

    return Response.json({ error: result.error || 'Failed to delete image.' }, { status: 500 });
  } catch (err) {
    console.error('[API Admin Delete Error]:', err);
    return Response.json(
      { error: err.message || 'Failed to delete image.' },
      { status: 500 }
    );
  }
});
