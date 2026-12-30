# DESIGN.md — nextjs_rust_flutter

> Single design reference for the whole application. Keep this in sync as the UI grows (patched continuously per user instruction). The UI lives in the Next.js PWA (`web-pwa/`); the Flutter shell only hosts the WebView, so design rules target the web UI.

- App domain: **pharmacy / medical-store management** (manage medicines, stock, patient records, sold medicines).
- Last updated: 2026-12-24 by Agent (shadow/border/outline rule + responsive layout).

## 0. Visual language
Soft, airy, card-based UI inspired by the supplied references (Comet Wallet, Knowledge dashboards): light tinted background, rounded cards, an indigo / periwinkle accent, circular tinted icon badges, muted secondary text, and pill-shaped buttons/badges. **Flat: no shadows** — separation comes from background contrast (surface vs accent-soft) and hairline borders. Mobile-first, and responsive up to tablet/desktop.

## 1. Principles
- **Mobile-first + responsive:** designed for low-end Android phones inside a WebView, but must also use space well on tablet/desktop web.
- **Consistent:** reuse tokens and components; avoid one-off styles.
- **Accessible:** sufficient contrast (WCAG AA), minimum 44x44px touch targets, semantic HTML, visible focus, respect `prefers-reduced-motion`.
- **Minimal:** ship the smallest UI that does the job (aligns with the `ponytail` skill).

## 2. Color tokens
Defined as CSS variables in `web-pwa/app/globals.css` using **oklch** and exposed to Tailwind v4 via `@theme inline` (utilities: `bg-background`, `text-foreground`, `bg-surface`, `bg-accent-soft`, `text-muted`, `border-border`, `bg-primary`, `text-primary-contrast`). Dark mode via `prefers-color-scheme`.

| Token | Light (oklch) | Dark (oklch) | Use |
|:---|:---|:---|:---|
| `--background` | `oklch(0.985 0.006 286)` | `oklch(0.293 0 0)` = #2C2C2C | page background |
| `--surface` | `oklch(1 0 0)` | `oklch(0.301 0 0)` = #2E2E2E | cards / rows |
| `--accent-soft` | `oklch(0.95 0.03 286)` | `oklch(0.34 0.02 286)` | icon badges, hero card |
| `--foreground` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` | primary text |
| `--muted` | `oklch(0.55 0.02 286)` | `oklch(0.72 0 0)` | secondary text |
| `--border` | `oklch(0.922 0.006 286)` | `oklch(0.37 0 0)` | hairline dividers / outlines |
| `--primary` | `oklch(0.585 0.233 277)` ~#6366f1 | `oklch(0.62 0.2 277)` | actions / accent |
| `--primary-contrast` | `oklch(1 0 0)` | `oklch(1 0 0)` | text on primary |

Dark surfaces are the user-specified **#2C2C2C** (page) and **#2E2E2E** (cards). Colors are authored in oklch per user instruction.

## 3. Typography
- **Font:** **IBM Plex Sans** app-wide (via `next/font/google`), weights 400 / 500 / 600 / 700. Fallback: `system-ui, sans-serif`.
- **Scale (rem):** 0.75 (xs), 0.875 (sm), 1 (base), 1.25 (lg), 1.5 (xl), 2 (2xl).
- **Weights:** 400 body, 500 medium, 600/700 headings. **Line-height:** 1.5 body, 1.2 headings.

## 4. Spacing, radius & the shadow / border / outline rule
- **4px base scale:** 4, 8, 12, 16, 24, 32, 48, 64.
- **Radius:** large — `rounded-2xl` (16px) to `rounded-3xl` (24px) for cards/rows; avatars, badges and pills fully rounded.
- **SHADOW — none (hard rule):** never use `box-shadow` / `shadow-*` / drop-shadow on any element. For separation, rely on background contrast (surface vs accent-soft) and, only when needed, a hairline border.
- **BORDER — 0.2px hairline:** when a border is used it must be exactly a **0.2px** hairline (as thin as possible) — `border-[0.2px] border-border` (dividers `border-b-[0.2px] border-border`). Never heavier.
- **OUTLINE — hairline, same as border:** decorative outlines follow the same **0.2px** hairline rule. The ONLY exception is the keyboard focus ring: keep it visible for accessibility (a ~2px `--primary` `focus-visible` outline is allowed, focus-only). No outline is used purely for elevation.
- **Content width:** ~640px max for a single reading column; respect safe-area insets (notches/gesture bars).

## 5. Components (conventions)
- Build as small, typed React components under `web-pwa/app/`. Prefer Tailwind utilities mapped to the tokens above; inline styles only for throwaway/demo code.
- **Cards:** `bg-surface` (or `bg-accent-soft` for a hero), `rounded-3xl`, hairline `border-[0.2px] border-border`. No shadow.
- **List rows:** circular `bg-accent-soft text-primary` icon badge + bold label + muted value + chevron; rows divided with `border-b-[0.2px] border-border`.
- **Icon badges:** 40px circle, `accent-soft` background, `primary`-colored line icon (1.8 stroke).
- **Buttons:** pill (`rounded-full`), min height 44px; primary = `bg-primary text-primary-contrast`, secondary = `bg-surface border-[0.2px] border-border`. No shadow.
- **Stat row:** 2–3 groups of bold value + muted label inside a `bg-surface` hairline-bordered pill.
- **Avatar:** circle with initials or image; optional status dot (hairline-bordered, no shadow ring).
- **Long lists:** use TanStack Virtual (per README) to stay smooth on low-end devices.

## 6. Styling approach
- Tailwind CSS v4 (`@tailwindcss/turbopack`), tokens exposed via `@theme inline`. Prefer token-mapped utilities; keep global CSS to tokens + resets.

## 7. Motion
- Subtle, under ~200ms, ease-out. Always respect `prefers-reduced-motion`.

## 8. Responsive layout
Mobile-first, then progressively use space on larger screens (Tailwind breakpoints `md` 768px, `lg` 1024px):
- **Mobile (default):** single column; a reading column centered with comfortable padding.
- **Tablet (`md`):** multi-up cards — e.g. list cards sit two-across (`md:grid-cols-2`).
- **Desktop (`lg`):** a two-column shell — a fixed-width left column (profile hero, may be `lg:sticky`) and a flexible right column for content; cap the overall width (e.g. `max-w-5xl`) so lines stay readable. Never leave a lone narrow column stranded in a wide empty viewport.

## 9. Current UI state
- Home route (`web-pwa/app/page.tsx`) is the **pharmacy store-owner profile screen**: a header (title + bell), a hero card (avatar + status dot, owner name, role, store chip, a 3-stat row — Medicines / Low stock / Sales today — and Edit Profile + Share pills), and two list cards — "Store" (store name / license no. / phone / location) and "Preferences" (low-stock alerts / daily sales report / help). Flat (no shadows), hairline borders, IBM Plex Sans, light + dark via tokens. Responsive: single column on mobile, two list columns on tablet, hero-left + lists-right on desktop. (The earlier Rust/WASM demo is retained as worker infra but no longer rendered.)

## Changelog
- 2026-12-24: Initial design foundation created alongside the Hello World milestone.
- 2026-12-24: Tokens moved to oklch; adopted IBM Plex Sans app-wide; dark surfaces set to #2C2C2C / #2E2E2E.
- 2026-12-24: Adopted the reference-inspired visual language (indigo accent, icon badges, pills, stat row) and built the user profile screen; re-contextualized to the pharmacy store owner.
- 2026-12-24: Removed ALL shadows; separation via background contrast and 0.2px hairline borders.
- 2026-12-24: Documented the explicit shadow (none) / border (0.2px) / outline (0.2px hairline, focus-ring exception) rule; added the responsive layout section and made the profile screen responsive (mobile / tablet / desktop).
