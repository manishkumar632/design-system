# Design System - portable, single-file UI guide (rules, tokens, scroll physics)

> Hand this single file to ANY AI agent to reproduce THIS app's UI *preciseness* in a brand-new app.
> It is deliberately **COLOR-AGNOSTIC**: copy everything except the color palette (bring your own brand
> colors, keep the token names/structure). The goal is an identical native-like feel — scroll physics,
> hairline thickness, radii, spacing, flatness, and scrollbar behavior — not the specific hues.
>
> Reference implementation: Next.js (App Router, TS) + Tailwind CSS v4, rendered inside a Flutter
> `webview_flutter` shell on Android. The rules target the OLD Android System WebView (the strictest
> target); if it looks right there, it looks right everywhere.

---

## 0. Non-negotiable rules (the checklist)
1. **No shadows, ever.** Separation comes from background contrast (`--surface` vs `--background`/`--accent-soft`) + a single hairline. Never add `box-shadow` for elevation.
2. **One border width only:** `--hairline-width: 0.2px`. EVERY border/outline/divider uses `border-[length:var(--hairline-width)]`. Never use any other width (no `border`, `border-2`, `0.5pt`, etc.). px, never pt (pt renders thicker).
3. **No visible scrollbar** on any element, on any screen (native apps show none). Scrolling still works.
4. **One centralized token source** (`app/globals.css`). Change a token once → the whole app changes. Never hardcode a value a token can hold.
5. **iOS-like scrolling:** keep native momentum, add rubber-band ONLY at the edges (see §5).
6. **Verify every change on a REAL device AND a REAL browser**, at all 8 responsive widths.
7. Touch targets >= 44x44px. Respect `prefers-reduced-motion`. A visible focus ring is the ONLY allowed outline exception (accessibility).

---

## 1. Centralized token architecture
Single source of truth = `app/globals.css`.
- Values live as CSS custom properties in `:root` (+ a dark override).
- Exposed to Tailwind v4 via `@theme` / `@theme inline` so utilities map to them.
- Components reference tokens ONLY (`border-[length:var(--hairline-width)]`, `rounded-card`, `rounded-pill`, `bg-surface`, `text-muted`, …). No raw magic numbers in component markup.

### Token block (copy verbatim; change only the COLOR values)
```css
@import "tailwindcss";

:root {
  /* ---- COLOR: swap per brand, KEEP the names (authored in oklch) ---- */
  --background: oklch(0.985 0.006 286);
  --foreground: oklch(0.205 0 0);
  --surface: oklch(1 0 0);
  --hero: oklch(0.95 0.03 286);
  --inset: oklch(1 0 0);
  --accent-soft: oklch(0.95 0.03 286);
  --muted: oklch(0.55 0.02 286);
  --border: oklch(0.922 0.006 286);
  --primary: oklch(0.585 0.233 277);
  --primary-contrast: oklch(1 0 0);

  /* ---- UI PRECISENESS: DO NOT change between apps ---- */
  --hairline-width: 0.2px;   /* the one and only border/outline width */
}

@theme {
  --radius-card: 1.5rem;   /* cards                         -> rounded-card */
  --radius-pill: 9999px;   /* buttons/chips/badges/search   -> rounded-pill */
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-surface: var(--surface);
  --color-hero: var(--hero);
  --color-inset: var(--inset);
  --color-accent-soft: var(--accent-soft);
  --color-muted: var(--muted);
  --color-border: var(--border);
  --color-primary: var(--primary);
  --color-primary-contrast: var(--primary-contrast);
  --font-sans: var(--font-ibm-plex-sans);
}
```
Dark mode: duplicate the color vars under `@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){ ... } }` and `:root[data-theme="dark"]{ ... }`. The UI-preciseness tokens (hairline, radii) are theme-independent.

---

## 2. Flatness & borders
- No shadows. Use surface-vs-background contrast for separation.
- Card border / list divider / outline: `border-[length:var(--hairline-width)] border-border` (dividers: `border-b-[length:var(--hairline-width)] border-border`).
- At ~2x device DPI, 0.2px renders as a crisp ~1 physical-px hairline. Changing `--hairline-width` in one place rescales EVERY border app-wide.

---

## 3. Scrollbar: always hidden (how + WHY)
**Why the obvious fix is not enough:** on the old Android System WebView the overlay scrollbar ignores `::-webkit-scrollbar{display:none}` and `scrollbar-width:none`. So in addition we physically push the bar into a clipped gutter.

**globals.css:**
```css
html, body { height: 100%; }
body { overflow: hidden; }            /* the PAGE never scrolls; one inner container does */
*, *::before, *::after { scrollbar-width: none; -ms-overflow-style: none; }
*::-webkit-scrollbar { width: 0 !important; height: 0 !important; display: none !important; }
.no-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
.no-scrollbar::-webkit-scrollbar { width: 0; height: 0; display: none; }
```

**The one scroll container (clip-gutter trick):**
- Parent: `overflow-hidden`.
- Scroller: `overflow-y-auto overflow-x-hidden no-scrollbar pr-6 [width:calc(100%+24px)]`.
- The scroller is 24px WIDER than its parent with a matching 24px right padding, so content keeps the full visible width while the scrollbar is painted 24px off the right edge, inside the parent's clipped region. Works on every WebView, no JS needed.

---

## 4. Scroll physics (iOS-like) — centralized `ScrollArea`
Principle: KEEP the WebView's native momentum for normal in-range scrolling (never hijack it). Add a rubber-band bounce ONLY at the top/bottom edges, using Apple's `UIScrollView` resistance curve.
- Resistance: `offset = (1 - 1/(x * c / d + 1)) * d`  (x = overscroll drag in px, c = 0.55, d = container height).
- Spring-back on release: `transform 420ms cubic-bezier(0.17, 0.89, 0.32, 1.1)` (slight overshoot = springy settle).
- The `touchmove` listener MUST be `{ passive: false }` so `preventDefault()` works during an edge pull; in-range moves return early so native momentum is untouched.

**`app/ScrollArea.tsx` (copy verbatim):**
```tsx
"use client";
import { useEffect, useRef, type ReactNode } from "react";

export default function ScrollArea({ children }: { children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const s = scroller.current, c = content.current;
    if (!s || !c) return;
    const RESIST = 0.55; // higher = looser pull
    const SPRING = "transform 420ms cubic-bezier(0.17, 0.89, 0.32, 1.1)";
    let startY = 0, dir = 0, pulling = 0;
    const rubber = (x: number, dim: number) => (1 - 1 / ((x * RESIST) / dim + 1)) * dim;
    const onStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY; pulling = 0;
      const atTop = s.scrollTop <= 0;
      const atBottom = s.scrollTop + s.clientHeight >= s.scrollHeight - 1;
      dir = atTop ? 1 : atBottom ? -1 : 0; c.style.transition = "";
    };
    const onMove = (e: TouchEvent) => {
      if (!dir) return;
      const dy = e.touches[0].clientY - startY;
      if ((dir === 1 && dy <= 0) || (dir === -1 && dy >= 0)) return;
      e.preventDefault();
      const dim = s.clientHeight || 600;
      const dist = Math.sign(dy) * rubber(Math.abs(dy), dim);
      pulling = dist; c.style.transform = `translate3d(0, ${dist}px, 0)`;
    };
    const onEnd = () => {
      if (pulling !== 0) { c.style.transition = SPRING; c.style.transform = "translate3d(0,0,0)"; pulling = 0; }
      dir = 0;
    };
    s.addEventListener("touchstart", onStart, { passive: true });
    s.addEventListener("touchmove", onMove, { passive: false });
    s.addEventListener("touchend", onEnd, { passive: true });
    s.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      s.removeEventListener("touchstart", onStart); s.removeEventListener("touchmove", onMove);
      s.removeEventListener("touchend", onEnd); s.removeEventListener("touchcancel", onEnd);
    };
  }, []);
  return (
    <div className="h-full overflow-hidden">
      <div ref={scroller} className="h-full overflow-y-auto overflow-x-hidden no-scrollbar pr-6 [width:calc(100%+24px)]">
        <div ref={content} className="min-h-full pb-24 lg:pb-0 will-change-transform">{children}</div>
      </div>
    </div>
  );
}
```
Also set on the scroller (globals.css `.no-scrollbar`): `-webkit-overflow-scrolling: touch; overscroll-behavior: contain; scroll-behavior: smooth;`.

---

## 5. Layout / navigation shell
- Desktop (lg+): fixed left sidebar (`w-60`) with a hairline right border. Mobile: fixed bottom nav with a hairline top border. Active nav item = pill (`rounded-pill`) with `bg-accent-soft text-primary`.
- ALL page content renders inside the single `ScrollArea` (so the scrollbar + physics rules apply everywhere, automatically).
- Mobile-first; verify responsiveness at 360 / 420 / 640 / 760 / 960 / 1080 / 1280 / 1440 dp.

---

## 6. Typography
- **IBM Plex Sans** app-wide via `next/font/google`, weights 400 / 500 / 600 / 700. Primary text `text-foreground`, secondary `text-muted`. No other font families.

---

## 7. Component recipes (atomic)
- **Card:** `bg-surface rounded-card border-[length:var(--hairline-width)] border-border p-4` (hero/large: `p-5`).
- **Primary button (pill):** `rounded-pill px-5 py-3 bg-primary text-primary-contrast font-semibold` (min-h 44px).
- **Secondary button (pill):** `rounded-pill px-5 py-3 bg-surface border-[length:var(--hairline-width)] border-border`.
- **Chip / badge:** `inline-flex items-center rounded-pill border-[length:var(--hairline-width)] border-border px-2 py-0.5 text-xs font-medium`.
- **Icon badge:** circular (`rounded-pill`), ~40-48px, `bg-accent-soft` tint.
- **List row:** left icon badge + label + right value + chevron; rows separated by `border-b-[length:var(--hairline-width)] border-border` (no divider on the last row).
- **Input/search:** `rounded-pill bg-inset border-[length:var(--hairline-width)] border-border px-4 h-12 outline-none`.

---

## 8. Verification protocol (every change)
1. Reproduce → find root cause → make the SMALLEST change that fully fixes it.
2. Verify on a REAL browser (CDP) AND a REAL Android device (adb).
3. Confirm the checklist (§0): no shadow, border == hairline token, no scrollbar, scroll feel intact, responsive at all 8 widths.
4. Record the change in the project tracker.

---

## 9. Porting to a NEW app (instructions for the next agent)
1. Copy this file + `app/globals.css` token block + `app/ScrollArea.tsx` + the AppShell scroll structure.
2. Swap ONLY the color values in `:root`. Keep `--hairline-width: 0.2px`, the radii tokens, the scrollbar clip trick, and the ScrollArea physics (RESIST=0.55, the spring curve) EXACTLY.
3. Build screens using the §7 recipes. Never introduce: a shadow, a raw border width, a visible scrollbar, or a non-token radius.
4. Verify on a real device + browser before declaring done.

> If you follow §0 + the token block + ScrollArea verbatim, the new app's UI preciseness will match this one exactly (only the colors differ).


---

## License & ownership

**Proprietary - all rights reserved.** This guide was created by and belongs to Manish Kumar. It is NOT open-source and is NOT licensed to any third party: no permission is granted to use, copy, modify, or distribute it without the owner's prior, explicit, written permission. See `LICENSE`.
