/**
 * Client-safe Cloudinary Delivery URL Optimizer.
 *
 * Enforces exactly 3 fixed transformation breakpoints to maximize Cloudinary's
 * Free Plan caching and eliminate unnecessary transformation credits:
 * - 'thumb':  w_300, h_300, c_fill, g_auto (cart item, drawer, admin table)
 * - 'card':   w_700, c_limit (catalog cards, product grid, collections)
 * - 'detail': w_1400, c_limit (product view main gallery)
 */

export const CLOUDINARY_BREAKPOINTS = {
  thumb: 'f_auto,q_auto,w_300,h_300,c_fill,g_auto',
  card: 'f_auto,q_auto,w_700,c_limit',
  detail: 'f_auto,q_auto,w_1400,c_limit',
};

/**
 * Injects f_auto,q_auto and one of 3 fixed breakpoint sizes into a Cloudinary URL.
 * Non-Cloudinary URLs or empty values are returned untouched.
 *
 * @param {string} url - Image URL
 * @param {'thumb' | 'card' | 'detail'} [size='card'] - Fixed breakpoint size
 * @returns {string} Optimized URL
 */
export function getOptimizedCloudinaryUrl(url, size = 'card') {
  if (!url || typeof url !== 'string') return url || '';
  if (!url.startsWith('https://res.cloudinary.com/')) return url;

  const transform = CLOUDINARY_BREAKPOINTS[size] || CLOUDINARY_BREAKPOINTS.card;

  const uploadIndex = url.indexOf('/image/upload/');
  if (uploadIndex === -1) return url;

  const prefix = url.slice(0, uploadIndex + '/image/upload/'.length);
  let remainder = url.slice(uploadIndex + '/image/upload/'.length);

  const parts = remainder.split('/');
  // If the first segment is an existing transformation flag (contains comma or starts with flag prefix)
  if (
    parts.length > 1 &&
    !parts[0].match(/^v\d+$/) &&
    (parts[0].includes(',') || /^[a-z]{1,2}_/.test(parts[0]))
  ) {
    parts.shift();
    remainder = parts.join('/');
  }

  return `${prefix}${transform}/${remainder}`;
}

/**
 * Extracts the Cloudinary public_id from a Cloudinary URL or raw public_id.
 *
 * @param {string} urlOrPublicId
 * @returns {string | null}
 */
export function extractCloudinaryPublicId(urlOrPublicId) {
  if (!urlOrPublicId || typeof urlOrPublicId !== 'string') return null;
  const trimmed = urlOrPublicId.trim();

  // If already a clean public ID
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
    return trimmed.replace(/\.[a-zA-Z0-9]+$/, '');
  }

  if (!trimmed.startsWith('https://res.cloudinary.com/')) return null;

  const uploadIndex = trimmed.indexOf('/image/upload/');
  if (uploadIndex === -1) return null;

  const pathAfterUpload = trimmed.slice(uploadIndex + '/image/upload/'.length);

  // Remove any transformations before the version or folder
  const segments = pathAfterUpload.split('/');
  while (
    segments.length > 0 &&
    (segments[0].includes(',') || /^[a-z]{1,2}_/.test(segments[0])) &&
    !segments[0].match(/^v\d+$/)
  ) {
    segments.shift();
  }

  // Remove version prefix if present (e.g. v1712345678)
  if (segments.length > 0 && /^v\d+$/.test(segments[0])) {
    segments.shift();
  }

  const publicIdWithExt = segments.join('/');
  if (!publicIdWithExt) return null;

  return publicIdWithExt.replace(/\.[a-zA-Z0-9]+$/, '') || null;
}
