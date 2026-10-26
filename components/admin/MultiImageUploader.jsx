'use client';

import { useState, useRef } from 'react';
import {
  UploadCloud,
  Star,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Plus,
  Loader2,
  ExternalLink,
  ImageIcon,
  Sparkles,
} from 'lucide-react';

export default function MultiImageUploader({
  name = 'imageUrl',
  label = 'Product Image Gallery',
  defaultImages = [],
  defaultValue = '',
  required = true,
  folder = 'slyth_shop/products',
}) {
  // Normalize initial images from defaultImages (array) or defaultValue (single string or JSON)
  const initialImages = () => {
    if (Array.isArray(defaultImages) && defaultImages.length > 0) {
      return defaultImages.filter(Boolean);
    }
    if (typeof defaultValue === 'string' && defaultValue.trim()) {
      const trimmed = defaultValue.trim();
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) return parsed.filter(Boolean);
        } catch {}
      }
      if (trimmed.includes('\n')) {
        return trimmed.split('\n').map((s) => s.trim()).filter(Boolean);
      }
      return [trimmed];
    }
    return [];
  };

  const [images, setImages] = useState(initialImages);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const fileInputRef = useRef(null);

  // Upload one or multiple files sequentially to Cloudinary
  const handleFiles = async (fileList) => {
    if (!fileList || fileList.length === 0) return;

    const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
    const files = Array.from(fileList).filter((f) => ALLOWED_MIME_TYPES.has(f.type));
    if (files.length === 0) {
      setError('Please select valid image files (JPEG, PNG, WebP, or AVIF).');
      return;
    }

    setError(null);
    setUploading(true);
    const newUploadedUrls = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setUploadProgress(`Uploading ${i + 1} of ${files.length} to Cloudinary...`);

      if (file.size > 4 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 4MB limit (Vercel constraint) and was skipped.`);
        continue;
      }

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
          throw new Error(data.error || `Upload failed for ${file.name}`);
        }

        newUploadedUrls.push(data.url);
      } catch (err) {
        console.error('[Upload error]', err);
        setError(err.message || 'Failed to upload image.');
      }
    }

    if (newUploadedUrls.length > 0) {
      setImages((prev) => [...prev, ...newUploadedUrls]);
    }

    setUploading(false);
    setUploadProgress('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const setAsFrontImage = (index) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [chosen] = copy.splice(index, 1);
      return [chosen, ...copy];
    });
  };

  const moveImage = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, item);
      return copy;
    });
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const addManualUrl = (e) => {
    e.preventDefault();
    const url = manualUrl.trim();
    if (!url) return;
    setImages((prev) => [...prev, url]);
    setManualUrl('');
    setShowManualInput(false);
  };

  // Serialized value submitted to form
  const serializedValue = images.length > 0 ? JSON.stringify(images) : '';

  return (
    <div className="space-y-4">
      {/* Hidden input storing the ordered JSON array of image URLs */}
      <input type="hidden" name={name} value={serializedValue} required={required} />

      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-300">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          <p className="text-micro text-zinc-400 mt-0.5">
            Add multiple angles (Front, Back, Side, Detail). Drag or use arrows to reorder.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowManualInput(!showManualInput)}
          className="text-micro uppercase tracking-wider text-zinc-400 hover:text-white transition"
        >
          {showManualInput ? 'Close URL Box' : '+ Add Image URL'}
        </button>
      </div>

      {/* Manual URL Input Box */}
      {showManualInput && (
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 p-2.5">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="Paste direct image URL (https://...)"
            className="focus-ring flex-1 rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-white placeholder-zinc-500"
          />
          <button
            type="button"
            onClick={addManualUrl}
            disabled={!manualUrl.trim()}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-50"
          >
            Add
          </button>
        </div>
      )}

      {/* Upload Zone / Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all duration-300 ${
          isDragging
            ? 'border-red-500 bg-red-500/10 shadow-[0_0_25px_rgba(239,68,68,0.25)]'
            : 'border-white/15 bg-black/30 hover:border-white/35 hover:bg-black/50'
        }`}
      >
        <div className="mb-2 rounded-full border border-white/10 bg-white/5 p-3 text-zinc-400 group-hover:text-red-400 group-hover:border-red-500/40 transition-all">
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-red-500" />
          ) : (
            <UploadCloud className="h-6 w-6 group-hover:scale-110 transition-transform" />
          )}
        </div>

        <p className="text-xs font-semibold text-white">
          {uploading
            ? uploadProgress || 'Uploading images to Cloudinary...'
            : 'Click or drag & drop multiple images here'}
        </p>
        <p className="mt-1 text-micro text-zinc-500">
          Upload Front, Back, Model & Detail views (JPEG, PNG, WebP, AVIF up to 4MB)
        </p>

        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
          <Sparkles className="h-3 w-3 text-red-400" />
          Cloudinary On-The-Fly Auto Optimization
        </span>
      </div>

      {/* Hidden native file input allowing multiple selections */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFiles(e.target.files);
          }
        }}
      />

      {error && (
        <p role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl p-3">
          {error}
        </p>
      )}

      {/* Gallery Cards Grid */}
      {images.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between text-micro uppercase tracking-widest text-zinc-400 px-1">
            <span>
              {images.length} {images.length === 1 ? 'Image' : 'Images'} Uploaded
            </span>
            <span className="text-zinc-500">
              Image #1 is the Primary Front Cover
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((url, index) => {
              const isFront = index === 0;
              const isCloudinary = url.includes('res.cloudinary.com');

              return (
                <div
                  key={`${url}-${index}`}
                  className={`group relative overflow-hidden rounded-xl border bg-black/60 p-3 transition-all duration-200 flex flex-col justify-between ${
                    isFront
                      ? 'border-red-500/70 shadow-[0_0_20px_rgba(239,68,68,0.2)] bg-gradient-to-b from-red-500/10 to-black/60'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  {/* Position Badge */}
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro font-bold uppercase tracking-wider ${
                        isFront
                          ? 'bg-red-600 text-white shadow-[0_0_10px_rgba(239,68,68,0.6)]'
                          : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {isFront ? (
                        <>
                          <Star className="h-3 w-3 fill-current" />
                          #1 Front Cover
                        </>
                      ) : (
                        `#${index + 1} Gallery`
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="rounded-md p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition"
                      title="Remove image"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Image Preview */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-white/5 bg-zinc-950 mb-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Product angle ${index + 1}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    {isCloudinary && (
                      <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono text-zinc-400 backdrop-blur-sm border border-white/10">
                        CDN
                      </span>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/5">
                    {!isFront ? (
                      <button
                        type="button"
                        onClick={() => setAsFrontImage(index)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-400 hover:text-red-300 transition"
                      >
                        <Star className="h-3 w-3" />
                        Set Front
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-red-400 flex items-center gap-1">
                        <Star className="h-3 w-3 fill-current" />
                        Main Photo
                      </span>
                    )}

                    {/* Move controls */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveImage(index, index - 1)}
                        className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-25 transition"
                        title="Move left/up"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === images.length - 1}
                        onClick={() => moveImage(index, index + 1)}
                        className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-25 transition"
                        title="Move right/down"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
