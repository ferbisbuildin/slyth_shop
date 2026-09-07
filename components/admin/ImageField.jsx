'use client';

import { useEffect, useRef, useState } from 'react';
import { Upload, Link2, ImageOff } from 'lucide-react';

import { uploadProductImage } from '@/app/admin/products/upload-actions';
import Input from '@/components/ui/Input';

/**
 * The product image: upload a file, or paste a URL.
 *
 * Whichever route is used, the value that reaches the form is a single hidden
 * `imageUrl` field, so the Server Action keeps one input to validate. Upload is
 * the default because it is the reason this component exists -- the previous
 * form offered only a URL box, which meant adding a product needed a deploy to
 * get the file into /public.
 *
 * The upload posts to its own Server Action rather than being part of the
 * product form: the admin sees the image before saving, and a failed upload
 * does not discard a half-filled form.
 */
export default function ImageField({ defaultValue = '', productId = null }) {
  const [url, setUrl] = useState(defaultValue);
  const [mode, setMode] = useState(defaultValue && !defaultValue.includes('/product-images/') ? 'url' : 'upload');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [broken, setBroken] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    setBroken(false);
  }, [url]);

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    const body = new FormData();
    body.append('file', file);
    if (productId) body.append('productId', productId);

    try {
      const result = await uploadProductImage(null, body);
      if (result?.error) setError(result.error);
      else if (result?.url) setUrl(result.url);
    } catch (err) {
      console.error('[ImageField]', err);
      setError('The upload failed. Please try again.');
    } finally {
      setUploading(false);
      // Clear the input so choosing the same file twice still fires onChange.
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      {/* The single value the form submits, whichever route produced it. */}
      <input type="hidden" name="imageUrl" value={url} />

      <div className="flex items-center justify-between gap-3">
        <span className="text-label font-semibold uppercase tracking-[0.2em] text-zinc-400">
          Product image
        </span>
        <div className="flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
          {[
            { key: 'upload', label: 'Upload', Icon: Upload },
            { key: 'url', label: 'URL', Icon: Link2 },
          ].map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              aria-pressed={mode === key}
              className={[
                'focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5',
                'text-micro font-semibold uppercase tracking-wider transition duration-300',
                'motion-reduce:transition-none',
                mode === key ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white',
              ].join(' ')}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/45">
          {url && !broken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt="Product preview"
              className="h-full w-full object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <ImageOff className="h-6 w-6 text-zinc-600" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          {mode === 'upload' ? (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={onFile}
                disabled={uploading}
                aria-label="Upload a product image"
                className="focus-ring block w-full cursor-pointer rounded-xl border border-white/10 bg-black/45 text-xs text-zinc-300 file:mr-3 file:cursor-pointer file:rounded-l-xl file:border-0 file:bg-white/5 file:px-4 file:py-3 file:text-xs file:font-semibold file:uppercase file:tracking-wider file:text-zinc-200 disabled:opacity-50"
              />
              <p className="text-micro text-zinc-400">
                JPEG, PNG, WebP or AVIF. Up to 5 MB.
              </p>
            </>
          ) : (
            <Input
              label=""
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/images/tee.png or https://…"
              aria-label="Product image URL"
            />
          )}

          {uploading && (
            <p role="status" className="text-micro text-zinc-300">
              Uploading…
            </p>
          )}
          {broken && url && (
            <p role="status" className="text-micro text-amber-400">
              That image could not be loaded. Check the address.
            </p>
          )}
          {error && (
            <p role="alert" className="text-micro text-red-400">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
