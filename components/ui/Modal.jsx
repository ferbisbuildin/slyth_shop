'use client';

import { useCallback, useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * A modal dialog that keyboard users can actually escape.
 *
 * The original modals in this codebase rendered a fixed overlay and nothing
 * else: no focus trap, no Escape handler, no focus restoration. Opening one
 * with a keyboard left the user tabbing through the page behind it, unable to
 * reach the close button and unable to tell where they were.
 *
 * This implements the four things a dialog owes its user:
 *   1. Focus moves into the dialog on open.
 *   2. Tab and Shift+Tab cycle within it, never behind it.
 *   3. Escape closes it.
 *   4. Focus returns to whatever opened it.
 *
 * Plus aria-modal and role="dialog" so assistive tech treats the rest of the
 * page as inert, and a labelled title so the dialog announces what it is.
 */
export default function Modal({ isOpen, onClose, title, children, className = '' }) {
  const panelRef = useRef(null);
  const previouslyFocused = useRef(null);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = panelRef.current?.querySelectorAll(FOCUSABLE);
      if (!focusable?.length) {
        // Nothing to focus inside; keep focus on the panel rather than letting
        // it escape to the page behind.
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return undefined;

    previouslyFocused.current = document.activeElement;

    // Focus the first control, or the panel itself if the dialog is only text.
    const focusable = panelRef.current?.querySelectorAll(FOCUSABLE);
    (focusable?.length ? focusable[0] : panelRef.current)?.focus();

    // A scrollable page behind a modal lets a mouse wheel move the wrong thing.
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = overflow;
      // Restore focus to the trigger, so Tab resumes where the user left off.
      previouslyFocused.current?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      // Click the backdrop to dismiss. The check keeps a click that started
      // inside the panel and drifted out from closing the dialog.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={[
          'focus-ring relative max-h-[90vh] w-full max-w-lg overflow-y-auto',
          'rounded-modal border border-white/8 bg-canvas p-6 sm:p-8',
          className,
        ].join(' ')}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="focus-ring absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-400 transition duration-300 hover:text-white motion-reduce:transition-none"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {title && (
          <h2 className="mb-5 pr-12 font-gothic text-2xl uppercase tracking-wider text-white">
            {title}
          </h2>
        )}

        {children}
      </div>
    </div>
  );
}
