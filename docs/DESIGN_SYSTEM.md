# Slyth — Design System

**Status:** Extracted from the existing codebase, not invented
**Last updated:** 2026-07-09
**Applies to:** the Next.js 15 App Router app at the repo root — React 19, Tailwind CSS v4

---

## 0. How this document came to be

Nobody sat down and designed a system for Slyth. Twenty-four components were built, and a system emerged inside them anyway. This document reads that system back out of the code, names it, and marks the places where it broke down.

Every token below was chosen by counting actual occurrences across `components/*.jsx`. Where usage was overwhelming, it became the token. Where usage was scattered, it became drift, and it is listed in §9 to be removed.

**This is a codification, not a redesign.** The brand voice is already correct. The job is to stop it eroding.

### The signal

The counts are bimodal, which is the useful thing. There is a steep cliff between the values that carry the design and the values that are accidents:

```
border-white/10   ███████████████████████████████  101
border-white/8    ████████████████████████████     94
bg-white/3        ██████████████████████           74
border-white/5    █████████████████████            72
border-red-500/40 ████████████████                 56
bg-black/45       ██████████████                   49
bg-white/5        ██████████                       34
bg-red-500        ██████████                       34
bg-red-600        █████████                        33
bg-red-500/10     █████████                        30
─────────────────────────── cliff ──────────────────────
border-red-500/30 ██████                           22
border-white/20   ██                                7
border-white/12   █                                 5
bg-black/25       █                                 5
bg-black/35                                         1
bg-black/30                                         1
bg-black/0                                          1
```

Ten values above the cliff. Twenty-seven below it. The ten are the system.

---

## 1. Design direction

Slyth sells to riders, lifters, and rebels. The tagline is *Built in Silence. Respected Forever.*

The existing design already understands this, and the restraint is the point:

- **The page is almost entirely black and grey.** Red is not a theme colour. It is an event — it appears when something is happening: an active state, a price, a destructive action, a limited drop.
- **Surfaces are barely there.** `bg-white/3` over black is a 3% wash. Cards are suggested by a hairline, not built from a fill. The interface recedes so the product photography does not have to fight it.
- **Type does the shouting.** `Metal Mania` for display, uppercase, wide-tracked. Everything else is quiet.
- **Corners are very round.** `rounded-[2.5rem]` on panels and `rounded-full` on every control. This is what keeps the near-black palette from reading as brutalist or as a developer's dark mode. It is the single most identity-carrying decision in the codebase and it must not be sanded down.

**The one thing to protect:** red is scarce. The moment a second accent colour is introduced, or red starts being used for ordinary surfaces, the design becomes a generic dark theme. Every proposal that adds a colour should be rejected by default.

---

## 2. Color

Defined in `app/globals.css` under `@theme`. Extend that block; do not add hex values in components.

### Foundation

| Token | Value | Role |
| :--- | :--- | :--- |
| `--color-void` | `#000000` | `<body>` background |
| `--color-canvas` | `#050507` | App shell, one step off pure black |

### Accent — use sparingly

| Token | Value | Role |
| :--- | :--- | :--- |
| `--color-slyth-red` | `#ef4444` | The accent. Tailwind `red-500`. |
| `--color-slyth-red-dark` | `#991b1b` | Pressed states, deep glows. |

`bg-red-600` (33 uses) is the **resting** state of a primary button; `bg-red-500` (34 uses) is its **hover**. The button gets brighter on hover, not darker. This inversion is deliberate — on a black page, brightness reads as approach. Keep it.

### Surfaces — over a black background

| Class | Uses | Role |
| :--- | :--- | :--- |
| `bg-white/3` | 74 | The card. Default raised surface. |
| `bg-white/5` | 34 | Hover on a card; nested surface. |
| `bg-black/45` | 49 | **Input fields.** Inputs are recessed — darker than the card they sit on, not lighter. |
| `bg-red-500/10` | 30 | Selected / active tint. |

### Borders — the primary structural device

Slyth builds structure from hairlines, not fills. Three weights, and they mean different things:

| Class | Uses | Meaning |
| :--- | :--- | :--- |
| `border-white/5` | 72 | **Divider.** Internal rules inside a card. |
| `border-white/8` | 94 | **Edge.** The outer boundary of a card. |
| `border-white/10` | 101 | **Control.** The edge of something interactive. |
| `border-red-500/40` | 56 | **Focus / selected.** Currently used for `:focus`. |

Read that again: an interactive edge (`/10`) is brighter than a card edge (`/8`), which is brighter than an internal divider (`/5`). Interactivity is encoded in border luminance. That is a real system and it was arrived at by feel. Preserve it.

### Text

| Class | Uses | Role |
| :--- | :--- | :--- |
| `text-white` | 320 | Headings, values, anything that matters |
| `text-zinc-300` | 31 | Body copy |
| `text-zinc-400` | 88 | Secondary / muted |
| `text-zinc-500` | 140 | Labels, eyebrows, metadata |
| `text-red-400` | 63 | Accent text, links, active nav |

> **Contrast warning.** `text-zinc-500` (`#71717a`) on `bg-white/3` over black yields roughly **4.0:1**. WCAG AA for normal-size text requires 4.5:1. It is used 140 times, mostly at `text-[10px]`, which makes it worse, not better. **Do not use `zinc-500` for anything a customer must read** — form labels, error text, prices, addresses. Confine it to decorative eyebrows, and move real labels to `zinc-400`.

---

## 3. Typography

Three families, loaded in `globals.css`.

| Token | Family | Use |
| :--- | :--- | :--- |
| `--font-gothic` | Metal Mania | Page titles only. 30 uses. |
| `--font-cinzel` | Cinzel | Section headings, eyebrows. 67 uses. |
| `--font-sans` | Outfit | Everything else. Body default. |

`Metal Mania` is a heavily-textured blackletter-adjacent face. It is legible at `text-3xl` and above and illegible below it. It appears exclusively on page titles (`font-gothic text-3xl md:text-5xl uppercase`), which is correct. **Never use it below `text-3xl`, and never for more than a few words.**

### Scale

Real distribution — this is an interface built from small text:

```
text-xs     ████████████████████████  242    Body default
text-[10px] ████████████             119     Labels, eyebrows
text-sm     █████████                 96     Emphasised body
text-[9px]  ███                       30     Badges
text-base   ██                        19     Card titles
text-5xl    █                         18     Page titles (desktop)
text-3xl    █                         16     Page titles (mobile)
```

Two arbitrary values, `text-[10px]` and `text-[9px]`, are used 149 times combined. They are load-bearing and should be named rather than repeated:

```css
@theme {
  --text-micro: 0.5625rem;  /* 9px  — badges */
  --text-label: 0.625rem;   /* 10px — eyebrows, form labels */
}
```

### Tracking

Wide letter-spacing on uppercase text is the second-most identity-carrying decision after the corner radius.

| Class | Uses | Pairs with |
| :--- | :--- | :--- |
| `tracking-wider` | 131 | `uppercase text-xs` — buttons |
| `tracking-widest` | 56 | `uppercase text-[9px]` — badges |
| `tracking-[0.2em]` | 27 | `font-cinzel` section headings |
| `tracking-[0.25em]` | 19 | eyebrows |
| `tracking-[0.3em]` / `[0.35em]` | 20 | hero eyebrows |

The rule: **the smaller the text, the wider the tracking.** Standardise the four arbitrary values to two — `0.2em` for headings, `0.3em` for eyebrows. There is no perceptible difference between `0.25em` and `0.3em` at 10px, and no reason to carry both.

---

## 4. Radius

The identity. Do not touch.

| Class | Uses | Applies to |
| :--- | :--- | :--- |
| `rounded-full` | 114 | **Every button, pill, badge, avatar.** No exceptions. |
| `rounded-xl` | 58 | Inputs, small tiles |
| `rounded-2xl` | 40 | Nested cards, list rows |
| `rounded-[2.5rem]` | 29 | **Page-level panels** |
| `rounded-[2rem]` | 20 | Modals |
| `rounded-3xl` | 14 | Product cards |

`rounded-[2.5rem]` and `[2rem]` are arbitrary and used 49 times. Name them:

```css
@theme {
  --radius-panel: 2.5rem;
  --radius-modal: 2rem;
}
```

`rounded-3xl` (14) vs `rounded-[2rem]` (20) are visually adjacent (1.5rem vs 2rem) and both used for card-like things. Collapse product cards onto `--radius-modal`.

---

## 5. Motion

| Class | Uses | Role |
| :--- | :--- | :--- |
| `duration-300` | 34 | **Default.** All hover, all colour transitions. |
| `duration-500` | 15 | Drawers, modal enter/exit |
| `duration-700` | 6 | Image zoom on hover |

> **Correction (2026-07-10).** An earlier draft of this document claimed `duration-750` in `ProductCard.jsx:25` was a dead class that generated no CSS. That was wrong, and it was written from a Tailwind v3 intuition. Tailwind v4 generates arbitrary numeric values on demand: `.duration-750` compiles to `transition-duration: .75s` and the image zoom runs correctly. Verified by reading the built stylesheet.
>
> It remains a **consistency** problem rather than a bug — 750ms is the only value outside the 300/500/700 set, for no reason anyone recorded. Fold it into `duration-700`.

`duration-1000` (3 uses) is for ambient background effects only. Never for anything a user is waiting on.

**No motion token respects `prefers-reduced-motion`. Zero uses of `motion-reduce:` in the codebase.** Every `transition` and `animate-` must gain a `motion-reduce:transition-none` / `motion-reduce:animate-none` variant. Vestibular disorders are not an edge case, and the scale/zoom transforms here are exactly the trigger class.

---

## 6. Accessibility — the outstanding debt

This is the largest quality problem in the frontend, and it is not cosmetic.

```
outline-none      47 occurrences
focus-visible      0 occurrences
aria-*             2 occurrences
motion-reduce      0 occurrences
```

**Forty-seven elements suppress the focus ring and none restore it.** A keyboard user tabbing through checkout — entering a shipping address, choosing a payment method — cannot see where they are on the page. They are typing blind into a form that takes their money.

This is a WCAG 2.1 **Level A** failure (2.4.7 Focus Visible), and for a commercial storefront in India it is a real accessibility-compliance exposure, not a code-review nit.

The fix is mechanical, and it comes with a design opportunity: `border-red-500/40` is already the visual language for "this element is focused." Make the focus ring the same idea, louder:

```jsx
// Replace every bare `outline-none`:
"outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
```

Bake it into the primitives in §7 and the debt is repaid once, in one place, rather than 47 times.

---

## 7. Primitives to build

Phase 1 of `IMPLEMENTATION_PLAN.md` splits the SPA into real routes and rewrites every view. **The primitives must land before that split**, or the same magic numbers get retyped across 12 new route files and this document becomes fiction.

Ship these into `components/ui/`. Each one absorbs the tokens above, plus the focus ring from §6, so no downstream component ever writes `bg-white/3` or `outline-none` again.

| Primitive | Absorbs | Notes |
| :--- | :--- | :--- |
| `<Button>` | `rounded-full`, `bg-red-600` → `hover:bg-red-500`, `uppercase text-xs tracking-wider` | Variants: `primary`, `secondary`, `ghost`, `danger`. Icon slot. |
| `<Panel>` | `rounded-[2.5rem] border-white/8 bg-white/3` | The page-level container. |
| `<Card>` | `rounded-[2rem] border-white/8 bg-white/3 hover:bg-white/5` | |
| `<Input>` / `<Select>` | `rounded-xl border-white/10 bg-black/45`, focus ring | Recessed, per §2. Owns its `<label>` and error text. |
| `<Badge>` | `rounded-full text-[9px] uppercase tracking-widest` | Variants: `accent`, `neutral`, `sale`. |
| `<SectionHeading>` | `font-cinzel text-xs uppercase tracking-[0.2em]` + bottom rule | The `border-b border-white/5` divider is part of it. |
| `<PageTitle>` | `font-gothic text-3xl md:text-5xl uppercase` | Guards the "never below `text-3xl`" rule. |
| `<Modal>` | `rounded-[2rem]`, backdrop, `duration-500` | Focus trap, `Esc` to close, restores focus on close. |
| `<Price>` | Reads paise, formats via `utils/format.js` | See below. |

**`<Price>` is not cosmetic.** `IMPLEMENTATION_PLAN.md` §3 mandates that all money is `BIGINT` paise and that floats never touch currency. A single component that accepts paise and renders a string is how that invariant gets enforced at the UI boundary instead of hoped for.

---

## 8. Rules

1. **No hex in components.** Colours come from `@theme` or a Tailwind class.
2. **No new accent colour.** Red is the only accent. Green and amber may appear *only* as semantic status (order confirmed, low stock) and never as decoration.
3. **Every control is `rounded-full`.** Every panel is `--radius-panel`.
4. **Inputs are darker than their card.** `bg-black/45` on `bg-white/3`. Never the reverse.
5. **Border luminance encodes interactivity.** `/5` divider → `/8` card edge → `/10` control edge.
6. **`outline-none` never appears without a matching `focus-visible:ring-*`.**
7. **Every `transition` has a `motion-reduce:` variant.**
8. **`font-gothic` never below `text-3xl`.**
9. **`text-zinc-500` never carries information the customer needs to read.**
10. **Arbitrary values must be named.** If you type `[2.5rem]` twice, it belongs in `@theme`.

---

## 9. Drift to remove

Each of these has fewer than 25 uses and a clear canonical neighbour. Fold them in during the Phase 1 rewrite; none is a deliberate choice.

| Found | Replace with |
| :--- | :--- |
| `border-white/12`, `border-white/20`, `border-white/25` | `border-white/10` |
| `border-red-500/20`, `/25`, `/30` | `border-red-500/40` |
| `bg-black/20`, `/25`, `/30`, `/35`, `/40` | `bg-black/45` |
| `bg-black/50`, `/60`, `/75`, `/80`, `/85`, `/90` | `bg-black/80` (overlays) |
| `bg-red-500/5`, `/15`, `/20` | `bg-red-500/10` |
| `bg-black/0` | remove |
| `tracking-[0.15em]`, `[0.25em]`, `[0.35em]` | `[0.2em]` headings, `[0.3em]` eyebrows |
| `text-[11px]` | `text-label` |
| `text-zinc-100`, `text-zinc-600`, `text-zinc-700` | `zinc-300` / `zinc-400` |
| `text-red-200`, `text-red-300`, `text-red-600` | `text-red-400` |
| `duration-750` | `duration-700` — **currently a no-op bug** |
| `rounded-3xl` (product cards) | `--radius-modal` |

**Swept 2026-07-10.** 357 replacements across the 24 view components; all 35 drift values are gone from real `className` strings.

Two things the table above got wrong, discovered while applying it:

- **`bg-red-500/20` survives**, as `Button`'s `danger:hover`. A hover state has to differ from its resting `/10`, and the table did not account for hover variants. Collapsing it would have made the button inert under the cursor.
- **`rounded-3xl` → `rounded-modal` is a visual change, not a rename.** 1.5rem becomes 2rem. Product cards are now slightly rounder. That is the intended direction, but it is not the no-op the sentence above implied.

> **Auditing the compiled CSS.** Tailwind v4 scans *every* file in the project, including markdown. The drift table on this page causes Tailwind to emit `.rounded-3xl`, `.duration-750`, and the rest — because it sees the class names here, in prose, and assumes they are used. The same applies to class names inside JSDoc comments.
>
> So `grep rounded-3xl` over the built stylesheet proves nothing. To check whether a class is really in use, grep the `className` strings of `components/**/*.jsx` with comments stripped. Roughly two hours were lost to this before the cause was found.

---

## 10. Sequencing

Fits between Phase 0 and Phase 1 of `IMPLEMENTATION_PLAN.md`.

- [ ] Extend `@theme` in `globals.css` with the named tokens from §2–§5
- [ ] Build `components/ui/` primitives (§7), each with the focus ring baked in
- [ ] Fix `duration-750` → `duration-700` in `ProductCard.jsx:25`
- [ ] Add `motion-reduce:` variants to every transition
- [ ] Sweep the drift table (§9)
- [ ] Audit `text-zinc-500` — anything a customer must read moves to `zinc-400`
- [ ] Verify: keyboard-tab the full checkout flow; focus is visible on every stop
- [ ] Verify: `prefers-reduced-motion: reduce` stops all transform animation
- [ ] Verify: contrast check on every text/surface pair, AA minimum

Then Phase 1 rebuilds the routes on top of the primitives, and the tokens survive the rewrite.
