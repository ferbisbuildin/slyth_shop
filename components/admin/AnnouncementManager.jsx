'use client';

import { useActionState, useState } from 'react';
import { Megaphone, Clock, Save, Sparkles, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { saveAnnouncementBanner } from '@/app/admin/(dashboard)/actions';
import Panel from '@/components/ui/Panel';
import SectionHeading from '@/components/ui/SectionHeading';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function AnnouncementManager({ initialSettings }) {
  const [state, formAction, pending] = useActionState(saveAnnouncementBanner, null);

  const [text, setText] = useState(initialSettings?.text || 'Limited Drop 01 Live Now');
  const [targetDate, setTargetDate] = useState(
    initialSettings?.targetDate ? initialSettings.targetDate.slice(0, 16) : '2026-12-31T23:59'
  );
  const [link, setLink] = useState(initialSettings?.link || '/shop?collection=Drop+01');
  const [highlight, setHighlight] = useState(initialSettings?.highlight || '');
  const [enabled, setEnabled] = useState(initialSettings?.enabled ?? true);

  return (
    <Panel className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-micro font-semibold uppercase tracking-widest text-red-500">
            <Megaphone className="h-4 w-4" />
            Storefront Header Banner & Drop Timer
          </div>
          <h2 className="text-xl font-bold text-white mt-1">Announcement & Drop Countdown</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Control the top announcement bar, promotional description, and live countdown timer displayed to all customers.
          </p>
        </div>

        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            name="enabled_preview"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-black/40 text-red-600 focus:ring-red-500"
          />
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Banner Visible
          </span>
        </label>
      </div>

      {/* Live Storefront Preview */}
      <div className="space-y-2">
        <span className="text-micro font-mono uppercase text-zinc-500 flex items-center gap-1.5">
          <Eye className="h-3 w-3" /> Live Storefront Preview
        </span>
        <div
          className={`relative rounded-xl border border-white/10 p-3 transition-opacity ${
            enabled ? 'opacity-100' : 'opacity-40'
          }`}
          style={{
            background:
              'linear-gradient(90deg, rgba(239,68,68,0.2), rgba(0,0,0,0.8), rgba(239,68,68,0.2))',
          }}
        >
          <div className="flex flex-wrap items-center justify-center gap-3 text-center text-xs text-red-100 uppercase tracking-[0.2em]">
            <span className="flex items-center gap-1.5 font-bold text-red-300">
              <Sparkles className="h-3.5 w-3.5 text-red-400 animate-pulse" />
              {text || 'Announcement Text'}
            </span>
            <div className="inline-flex items-center gap-1 rounded bg-black/50 border border-red-500/30 px-2 py-0.5 font-mono text-[11px] text-white">
              <Clock className="h-3 w-3 text-red-400" />
              <span>
                {targetDate ? new Date(targetDate).toLocaleDateString() : 'Target Date'} (Countdown Live)
              </span>
            </div>
            {highlight && (
              <span className="hidden sm:inline text-zinc-300 font-semibold text-[11px]">
                · {highlight}
              </span>
            )}
          </div>
          {!enabled && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 rounded-xl">
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                Banner Currently Hidden
              </span>
            </div>
          )}
        </div>
      </div>

      {state?.error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{state.error}</span>
        </div>
      )}

      {state?.success && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-xs text-green-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-green-400" />
          <span>{state.success}</span>
        </div>
      )}

      {/* Settings Form */}
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="enabled" value={enabled ? 'on' : 'off'} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-1">
              Banner Text / Description
            </label>
            <input
              type="text"
              name="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. Limited Drop 01 Live Now"
              required
              className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-xs text-white sm:text-sm placeholder-zinc-500"
            />
          </div>

          <div>
            <label className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-1">
              Countdown Target Date & Time
            </label>
            <input
              type="datetime-local"
              name="targetDate"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              required
              className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-xs text-white sm:text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-1">
              Destination URL
            </label>
            <input
              type="text"
              name="link"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="/shop?collection=Drop+01"
              className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-xs text-white sm:text-sm placeholder-zinc-500"
            />
          </div>

          <div>
            <label className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-1">
              Subtext / Promotion Note
            </label>
            <input
              type="text"
              name="highlight"
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              placeholder="Leave empty to show the free-shipping threshold automatically"
              className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-xs text-white sm:text-sm placeholder-zinc-500"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <Button type="submit" disabled={pending} className="gap-2">
            <Save className="h-4 w-4" />
            {pending ? 'Saving Changes...' : 'Save Banner & Timer'}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
