# Design System — portable UI rules, tokens & scroll physics

A single, portable **UI design system** you can hand to any AI agent (or developer) to reproduce a
premium, native-feeling app UI in a brand-new project. Instead of copying these files into every new
project (and risking losing them), point the agent at this repository URL.

> Reference implementation: Next.js (App Router, TypeScript) + Tailwind CSS v4, rendered inside a
> Flutter `webview_flutter` shell on Android. The rules target the old Android System WebView (the
> strictest target) — if it looks right there, it looks right everywhere.

## Start here

Read **[`UI_SYSTEM.md`](./UI_SYSTEM.md)** first — it is the complete, **color-agnostic** handoff
guide. It contains the non-negotiable rules, the token block, the scrollbar technique, the
scroll-physics code, the component recipes, and porting instructions. `DESIGN.md` is the fuller
design reference from the reference app.

## What's inside

| File | Purpose |
|---|---|
| `UI_SYSTEM.md` | Portable, color-agnostic design system + agent handoff guide (START HERE). |
| `DESIGN.md` | Full design-system reference (principles, color tokens, typography, components). |
| `code/globals.css` | The centralized token source: oklch color tokens, the single `--hairline-width`, radii, dark mode, and the scrollbar-hiding rules. |
| `code/ScrollArea.tsx` | The iOS-like scroll physics (native momentum + edge rubber-band) as a drop-in React component. |

## The non-negotiable rules (summary)

1. **No shadows, ever** — separation comes from surface/background contrast + a single hairline.
2. **One border width only:** `--hairline-width: 0.2px`; every border/outline/divider uses `border-[length:var(--hairline-width)]` (px, never pt).
3. **No visible scrollbar** on any element, on any screen (scrolling still works).
4. **One centralized token source** (`globals.css`) — change a token once, the whole app changes.
5. **iOS-like scrolling** — keep native momentum, add a rubber-band only at the edges.
6. **Verify every change on a real device AND a real browser**, at all 8 responsive widths (360 / 420 / 640 / 760 / 960 / 1080 / 1280 / 1440 dp).
7. Touch targets >= 44x44px; respect `prefers-reduced-motion`; the only allowed outline is a visible focus ring.

## How to use (new project)

1. Give an AI agent this repo URL, or clone it:
   ```bash
   git clone https://github.com/manishkumar632/design-system.git
   ```
2. Copy the `code/globals.css` token block, `code/ScrollArea.tsx`, and the AppShell scroll structure into the new app.
3. **Swap only the color values** in `:root`. Keep `--hairline-width: 0.2px`, the radii tokens, the scrollbar clip trick, and the `ScrollArea` physics (`RESIST = 0.55`, the spring curve) exactly.
4. Build screens with the component recipes in `UI_SYSTEM.md` §7. Never introduce a shadow, a raw border width, a visible scrollbar, or a non-token radius.
5. Verify on a real device + browser before declaring done.

## License & ownership

**Proprietary — all rights reserved.** This design system was created by and belongs to Manish Kumar.
It is **not** open-source and is **not** licensed to any third party: no permission is granted to use,
copy, modify, or distribute it without the owner's prior, explicit, written permission. See
[`LICENSE`](./LICENSE).
