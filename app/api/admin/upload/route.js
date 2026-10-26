import 'server-only';
import { withAdmin, audit } from '@/lib/admin';
import { uploadToCloudinary, deleteFromCloudinary } from '@/lib/cloudinary';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit

export const POST = withAdmin(async (request, { admin }) => {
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
        { error: 'Image size exceeds maximum limit of 10MB.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const folder = String(formData.get('folder') || 'slyth_shop/products').trim();

    const uploadResult = await uploadToCloudinary(buffer, { folder });

    await audit(admin, 'media.upload', {
      targetType: 'cloudinary_image',
      targetId: uploadResult.publicId,
      metadata: {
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
    return Response.json({ error: err.message || 'Failed to delete image.' }, { status: 500 });
  }
});
