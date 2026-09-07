/**
 * Image file validation for admin uploads.
 *
 * Pure, so it can be unit tested without a Supabase connection or a browser.
 *
 * The rule that matters: the file's *content* decides its type, not the
 * client-supplied `type` field or the filename extension. Both of those are
 * attacker-controlled. A bucket that accepts whatever the browser claims is an
 * open file host wearing an allowlist.
 */

/** 5 MB, matching the bucket's file_size_limit in migration 0010. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

/** products.id is a uuid (migration 0001). Anything else is not a product id. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** File extension per detected type. Never taken from the uploaded filename. */
const EXTENSION = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export class ImageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ImageError';
  }
}

const startsWith = (bytes, signature, offset = 0) =>
  signature.every((b, i) => bytes[offset + i] === b);

/**
 * The image type implied by the file's leading bytes, or null.
 *
 * Deliberately narrow: these four formats and nothing else. An SVG is a script
 * container as much as an image and is not in the list -- serving one from our
 * own origin would hand an attacker stored XSS.
 */
export function sniffImageType(bytes) {
  // JPEG: FF D8 FF
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';

  // RIFF....WEBP
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return 'image/webp';
  }

  // AVIF: an ISO base-media file whose `ftyp` box advertises the `avif` brand.
  //
  // The brand is NOT always the major brand at offset 8: encoders routinely
  // write major brand `mif1` and list `avif` among the compatible brands that
  // follow. Matching only offset 8 rejects a large share of real AVIF files, so
  // the compatible-brand list is scanned too.
  if (startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4)) {
    // ftyp layout: [0..3] box size, [4..7] 'ftyp', [8..11] major brand,
    // [12..15] minor version, [16..] compatible brands, four bytes each.
    const AVIF = [0x61, 0x76, 0x69, 0x66]; // 'avif'
    if (startsWith(bytes, AVIF, 8)) return 'image/avif';

    // Bounded by the declared box size so a crafted header cannot walk the
    // whole buffer, and by the buffer itself so a lying size cannot overrun.
    const boxSize = (bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3];
    const limit = Math.min(boxSize > 0 ? boxSize : bytes.length, bytes.length);
    for (let offset = 16; offset + 4 <= limit; offset += 4) {
      if (startsWith(bytes, AVIF, offset)) return 'image/avif';
    }
  }

  return null;
}

/**
 * Validate an uploaded image and decide where it should be stored.
 *
 * `bytes` is a Uint8Array of the file's contents; `size` its byte length.
 * Returns the detected content type and an object key. The key is generated,
 * never derived from the uploaded filename: a filename can contain `../`,
 * a null byte, or 200 characters of unicode, and none of that belongs in a
 * storage path.
 */
export function validateImageUpload({ bytes, size, productId = null, now = Date.now, random = Math.random }) {
  if (!size) throw new ImageError('That file is empty.');

  if (size > MAX_IMAGE_BYTES) {
    const mb = (size / (1024 * 1024)).toFixed(1);
    throw new ImageError(`That image is ${mb} MB. The limit is 5 MB.`);
  }

  const detected = sniffImageType(bytes);
  if (!detected) {
    throw new ImageError('That file is not a JPEG, PNG, WebP or AVIF image.');
  }

  const stamp = now();
  const suffix = Math.floor(random() * 1e9)
    .toString(36)
    .padStart(6, '0');

  // productId arrives from a form field, so it is attacker-controlled and must
  // not be interpolated into an object key on trust: a value containing `/` or
  // `..` would write outside the folder this upload belongs to. Products are
  // uuid primary keys, so anything that is not a uuid is not a product id, and
  // the upload is filed as unassigned rather than rejected -- the id is only a
  // filing convenience, not part of the security boundary.
  const isUuid = typeof productId === 'string' && UUID_RE.test(productId);
  const folder = isUuid ? `products/${productId}` : 'products/unassigned';

  return {
    contentType: detected,
    path: `${folder}/${stamp}-${suffix}.${EXTENSION[detected]}`,
  };
}
