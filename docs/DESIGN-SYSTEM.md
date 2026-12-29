# UML Studio design system

The code is the source of truth. The tokens live in `src/app/globals.css` and are exposed to Tailwind 4 through `@theme inline`. The [Figma file "UML Studio Design System"](https://www.figma.com/design/gWU1ByGk3eOTcEAAP8tzHv) mirrors this page: color variables in Light and Dark modes, text styles, components and screen captures.

## Color tokens

| Token | Tailwind | Light | Dark | Use |
|---|---|---|---|---|
| `--bg` | `bg-bg` | `#ffffff` | `#0b0b0f` | Page and panel background |
| `--fg` | `text-fg` | `#18181b` | `#e4e4e7` | Text and icons. Use opacity for hierarchy: `fg/70` body, `fg/60` secondary, `fg/40` labels, `fg/30` hints |
| `--muted` | `bg-muted` | `#f4f4f5` | `#1c1c22` | Hover states, code blocks, subtle fills |
| `--line` | `border-line` | `#e4e4e7` | `#27272a` | Borders and dividers |
| `--accent` | `bg-accent`, `text-accent` | `#6366f1` | `#818cf8` | Primary actions, links, focus rings. Tints: `accent/10`, `accent/15`, `accent/25` |
| `--dot` | `.dot-grid` | `#d4d4d8` | `#2a2a31` | 16px dotted canvas behind diagrams |

Dark mode is the `.dark` class on `<html>` (`@custom-variant dark`). Error: `rgb(239 68 68)` (red-500). Star icon: `amber-500`.

## Typography

- **Sans:** Geist (`next/font/google`, `--font-geist-sans`)
- **Wordmark:** Caveat Bold, used only for the logo
- **Mono:** Geist Mono (`--font-geist-mono`), used for the code editor, snippets and template source

| Role | Classes |
|---|---|
| Hero | `text-4xl sm:text-6xl font-semibold tracking-tight` |
| Section title | `text-3xl font-semibold tracking-tight` |
| Card title | `font-semibold` (16px) |
| Lead | `text-lg text-fg/70` |
| Body / UI | `text-sm` (14px) |
| Caption / label | `text-xs` or `text-[11px] font-medium uppercase tracking-wide text-fg/40` |

## Radius, spacing, size

- Radius: `rounded-md` (6px) for buttons and inputs, `rounded-lg` (8px) for primary buttons and toolbars, `rounded-xl` (12px) for icon tiles, `rounded-2xl` (16px) for cards and code blocks, `rounded-full` for pills.
- Control heights: `h-8` (32px) toolbar buttons, `h-11` (44px) primary call-to-action.
- Editor top bar: `h-14`. Page width: `max-w-6xl` with `px-4 sm:px-6`.
- Spacing follows the Tailwind 4px scale. Sections are separated by `mt-14` / `py-20`.

## Components

| Component | Recipe |
|---|---|
| Primary button | `h-11 rounded-lg bg-accent px-6 font-medium text-white shadow-lg shadow-accent/25 hover:bg-accent/90` |
| Secondary button | `h-11 rounded-lg border border-line px-6 font-medium hover:bg-muted` |
| Toolbar button | `h-8 rounded-md px-3 text-sm hover:bg-muted`; Save uses `bg-accent text-white` |
| AI button | `h-8 rounded-md border border-accent/30 bg-accent/10 px-3 text-sm font-medium text-accent` |
| Icon button | `size-8 rounded-md text-fg/70 hover:bg-muted hover:text-fg` (16px Lucide icon) |
| Badge / pill | `rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent` |
| Icon tile | `size-10 rounded-xl bg-accent/10 text-accent` |
| Card | `rounded-2xl border border-line p-5 hover:border-accent/40` |
| Menu | `Menu` in `src/components/menu.tsx`, a `rounded-lg border border-line bg-bg shadow-lg` panel |
| Dialog | `Modal` in `src/components/modal.tsx`: native `<dialog>`, closes on Escape and on the backdrop |
| Star pill | `h-8 rounded-md border border-line px-2.5 text-sm` with a GitHub mark and an amber star |

Icons come from [Lucide](https://lucide.dev) at 13–16px.

## Logo

Brand mark A (`src/components/logo-mark.tsx`) shows two hand-drawn classes (yellow `#FFEC99`, violet `#D0BFFF`) linked to a use case (blue `#A5D8FF`). It sits on a cream tile `#FFF8E7` with ink `#1E1E1E` strokes, at 96×96 with 22px corners. The favicon uses the ink-tile variant. The site header wordmark "UML Studio" is set in Caveat Bold at 24px (`src/components/logo.tsx`), the closest free match to Excalidraw's hand-drawn Virgil. The editor top bar uses Geist SemiBold at 16px instead.

## Responsive rules

- Below `sm` (640px), the editor keeps Templates, Snippets, AI, My diagrams, Share and Download in a second row under the title and Save.
- Grid children that hold `<pre>` or images need `min-w-0`, so long lines scroll inside them instead of widening the page.
