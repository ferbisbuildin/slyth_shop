'use client';

import { useState, useRef } from 'react';
import { UploadCloud, Check, Copy, RefreshCw, X, Image as ImageIcon, Loader2 } from 'lucide-react';

export default function ImageUploader({
  name = 'imageUrl',
  label = 'Product Image',
  defaultValue = '',
  required = false,
  folder = 'slyth_shop/products',
}) {
  const [imageUrl, setImageUrl] = useState(defaultValue || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;

    const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, WebP, or AVIF).');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError('Image is larger than 4MB limit (Vercel payload constraint).');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Upload failed.');
      }

      setImageUrl(data.url);
    } catch (err) {
      console.error('[ImageUpload]', err);
      setError(err.message || 'Failed to upload image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const copyUrl = async () => {
    if (!imageUrl) return;
    try {
      await navigator.clipboard.writeText(imageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const isCloudinary = imageUrl.includes('res.cloudinary.com');

  return (
    <div className="space-y-3">
      {/* Hidden input to pass value in standard HTML form submissions */}
      <input type="hidden" name={name} value={imageUrl} required={required} />

      <div className="flex items-center justify-between">
        <label className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setShowManualInput(!showManualInput)}
          className="text-micro uppercase tracking-widest text-zinc-500 hover:text-white transition"
        >
          {showManualInput ? 'Hide URL input' : 'Paste custom URL'}
        </button>
      </div>

      {/* Manual URL Input Fallback */}
      {showManualInput && (
        <div className="flex items-center gap-2">
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://... or /images/..."
            className="focus-ring flex-1 rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-xs text-white placeholder-zinc-500"
          />
          {imageUrl && (
            <button
              type="button"
              onClick={() => setImageUrl('')}
              className="rounded-lg p-2 text-zinc-400 hover:text-red-400 transition"
              title="Clear"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Current Image Preview */}
      {imageUrl ? (
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/60 p-4 transition-all duration-300 hover:border-white/20">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-950 flex items-center justify-center shadow-lg group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Product Preview"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              {uploading && (
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2 backdrop-blur-sm">
                  <Loader2 className="h-6 w-6 animate-spin text-red-500" />
                  <span className="text-[10px] text-zinc-300 uppercase tracking-widest">Uploading...</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2 text-left w-full sm:w-auto">
              <div className="flex flex-wrap items-center gap-2">
                {isCloudinary ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 border border-red-500/30 px-2.5 py-0.5 text-micro font-semibold uppercase tracking-wider text-red-400">
                    Cloudinary CDN
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-micro font-semibold uppercase tracking-wider text-zinc-400">
                    Static / Custom URL
                  </span>
                )}
                <span className="text-micro text-zinc-500">Auto-Optimized</span>
              </div>

              <p className="truncate text-xs font-mono text-zinc-400 max-w-md" title={imageUrl}>
                {imageUrl}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-micro font-semibold uppercase tracking-wider text-zinc-300 hover:border-white/30 hover:bg-white/10 hover:text-white transition"
                >
                  <RefreshCw className={`h-3 w-3 ${uploading ? 'animate-spin' : ''}`} />
                  Replace image
                </button>

                <button
                  type="button"
                  onClick={copyUrl}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-micro font-semibold uppercase tracking-wider text-zinc-300 hover:border-white/30 hover:bg-white/10 hover:text-white transition"
                >
                  {copied ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy link'}
                </button>

                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-1.5 text-micro font-semibold uppercase tracking-wider text-red-400 hover:border-red-500/40 hover:bg-red-500/10 transition"
                >
                  <X className="h-3 w-3" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Empty Drag & Drop Dropzone */
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-300 ${
            isDragging
              ? 'border-red-500 bg-red-500/10 shadow-[0_0_20px_rgba(239,68,68,0.2)]'
              : 'border-white/15 bg-black/30 hover:border-white/30 hover:bg-black/50'
          }`}
        >
          <div className="mb-3 rounded-full border border-white/10 bg-white/5 p-4 text-zinc-400 group-hover:text-red-400 group-hover:border-red-500/30 transition-all duration-300">
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-red-500" />
            ) : (
              <UploadCloud className="h-6 w-6 group-hover:scale-110 transition-transform duration-300" />
            )}
          </div>

          <p className="text-xs font-semibold text-white">
            {uploading ? 'Uploading to Cloudinary...' : 'Click to upload or drag & drop'}
          </p>
          <p className="mt-1 text-micro text-zinc-500">
            JPEG, PNG, WebP or AVIF (up to 4MB)
          </p>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-micro font-medium uppercase tracking-wider text-zinc-400 group-hover:border-white/20 group-hover:text-zinc-200 transition">
            <ImageIcon className="h-3 w-3" />
            Powered by Cloudinary CDN
          </span>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
          }
        }}
      />

      {error && (
        <p role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-2.5">
          {error}
        </p>
      )}
    </div>
  );
}
