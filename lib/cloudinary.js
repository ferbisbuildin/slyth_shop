import 'server-only';
import { v2 as cloudinary } from 'cloudinary';
import {
  getOptimizedCloudinaryUrl,
  extractCloudinaryPublicId,
  CLOUDINARY_BREAKPOINTS,
} from './cloudinary-url';

export { getOptimizedCloudinaryUrl, extractCloudinaryPublicId, CLOUDINARY_BREAKPOINTS };

// Configure Cloudinary once
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Upload an image buffer to Cloudinary with incoming transformations.
 * Raw uploads are capped at 1600x1600 and optimized *before* storage
 * to preserve Cloudinary Free Plan storage and transformation credits.
 *
 * @param {Buffer} buffer - Raw file buffer
 * @param {Object} options - Upload options
 * @param {string} [options.folder='slyth_shop/products'] - Cloudinary folder
 * @param {string} [options.publicId] - Optional custom public ID
 * @param {string[]} [options.tags=['slyth', 'products']] - Tags for organization
 * @returns {Promise<{ url: string, secureUrl: string, publicId: string, width: number, height: number, format: string, bytes: number }>}
 */
export async function uploadToCloudinary(buffer, options = {}) {
  const {
    folder = 'slyth_shop/products',
    publicId,
    tags = ['slyth', 'products'],
  } = options;

  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Cloudinary is not configured. Please check environment variables.');
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        tags,
        resource_type: 'image',
        // Incoming transformation: cap dimensions & auto compress BEFORE Cloudinary stores the file
        transformation: [
          { width: 1600, height: 1600, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary] Upload failed:', error);
          return reject(new Error(error.message || 'Image upload to Cloudinary failed.'));
        }
        resolve({
          url: result.secure_url || result.url,
          secureUrl: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Delete an image from Cloudinary by its public ID.
 *
 * @param {string} publicId
 */
export async function deleteFromCloudinary(publicId) {
  if (!publicId) return { ok: false, error: 'No public ID provided.' };
  try {
    const res = await cloudinary.uploader.destroy(publicId);
    return { ok: res.result === 'ok', result: res.result };
  } catch (err) {
    console.error('[Cloudinary] Deletion error:', err.message);
    return { ok: false, error: err.message };
  }
}

/**
 * Safely delete an image from Cloudinary given a full Cloudinary URL or publicId.
 * Never throws — wrapped in try/catch to protect database operations from network hiccups.
 *
 * @param {string} urlOrPublicId
 * @returns {Promise<{ ok: boolean, result?: string, error?: string }>}
 */
export async function deleteCloudinaryImage(urlOrPublicId) {
  const publicId = extractCloudinaryPublicId(urlOrPublicId);
  if (!publicId) {
    return { ok: false, error: 'Not a valid Cloudinary URL or public ID.' };
  }

  // Safety guard: only allow destroying assets strictly within the slyth_shop namespace
  if (!publicId.startsWith('slyth_shop/')) {
    return { ok: false, error: 'Cannot delete assets outside slyth_shop namespace.' };
  }

  return deleteFromCloudinary(publicId);
}

/**
 * Generate an on-the-fly transformed Cloudinary URL.
 * e.g., getOptimizedImageUrl(publicId, { width: 600, height: 600, crop: 'fill' })
 */
export function getOptimizedImageUrl(publicIdOrUrl, options = {}) {
  if (!publicIdOrUrl) return '';

  const {
    width,
    height,
    crop = 'limit',
    quality = 'auto',
    format = 'auto',
  } = options;

  // If this is already a full Cloudinary URL and not just a publicId:
  if (publicIdOrUrl.startsWith('https://res.cloudinary.com/')) {
    const transformations = [];
    if (width) transformations.push(`w_${width}`);
    if (height) transformations.push(`h_${height}`);
    if (crop) transformations.push(`c_${crop}`);
    if (quality) transformations.push(`q_${quality}`);
    if (format) transformations.push(`f_${format}`);

    if (transformations.length > 0) {
      const transformString = transformations.join(',');
      return publicIdOrUrl.replace('/upload/', `/upload/${transformString}/`);
    }
    return publicIdOrUrl;
  }

  return cloudinary.url(publicIdOrUrl, {
    width,
    height,
    crop,
    quality,
    fetch_format: format,
    secure: true,
  });
}
