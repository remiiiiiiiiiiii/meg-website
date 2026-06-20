# Design

## Theme
Light. Off-white paper ground with ink-dark type and a single warm brass accent
pulled from flute-key metal. Restrained color strategy: tinted neutrals carrying
most of the surface, brass used sparingly for dates, links, and active states.
Never heavy, never corporate white.

## Colors

| Token | Value | Role |
|---|---|---|
| `--ink` | `oklch(13% 0.008 60)` / `#141210` | Primary text, wordmark, borders |
| `--paper` | `oklch(96% 0.008 75)` / `#F6F2EC` | Page background |
| `--surface` | `oklch(100% 0 0)` / `#FFFFFF` | Cards, content wells |
| `--brass` | `oklch(60% 0.07 60)` / `#A8845A` | Accent: links, dates, underlines |
| `--brass-deep` | `oklch(45% 0.07 55)` / `#6F5230` | Hover, active brass states |
| `--muted` | `oklch(47% 0.008 30)` / `#6B6660` | Secondary text, captions, labels |
| `--rule` | `oklch(88% 0.008 70)` / `#E2DBD0` | Hairlines, dividers |

Color strategy: Restrained. Tinted neutrals across the full surface; brass at
≤10% of any given view. The paper background is warm off-white, never pure
white, and always tinted toward the brass hue.

## Typography

### Typefaces
- **Display:** Fraunces (variable, opsz + soft style) — fallback: Tiempos Headline, Georgia, serif
- **Body:** Inter (variable) — fallback: system-ui, -apple-system, sans-serif
- **Wordmark:** Fraunces, uppercase, tracking +0.18em, weight 500

### Type scale
| Level | Size | Line-height | Notes |
|---|---|---|---|
| h1 | 4.5rem (clamp 3rem mobile) | 5rem (3.4rem mobile) | Display, letter-spacing -0.02em |
| h2 | 2.75rem | 3.2rem | Section headers |
| h3 | 1.75rem | 2.2rem | Sub-sections |
| h4 | 1.25rem | 1.6rem | |
| body | 1.0625rem | 1.75rem | |
| small | 0.875rem | 1.4rem | Captions, meta |
| eyebrow | 0.75rem | 1.2rem | Uppercase, tracking +0.18em, brass color |

### Reading width
Long-form content (bio, teaching): max-width 68ch.

## Spacing
xs 0.25rem · sm 0.5rem · md 1rem · lg 2rem · xl 4rem · 2xl 8rem · 3xl 12rem

Section vertical padding: 8rem desktop / 4rem tablet / 3rem mobile.
First section after page-header: 4rem desktop / 3rem tablet / 2rem mobile.

## Elevation & Borders
- **Radius:** 0 everywhere (sharp). Exception: circular audio play buttons (border-radius: 999px).
- **Shadows:** None by default. Sticky nav: `0 1px 0 rgba(20,18,16,0.06)`. Mobile dropdown: `0 8px 24px rgba(20,18,16,0.09)`.
- **Borders:** 1px `--rule` for dividers and card edges. 1px `--ink` for primary buttons. 1px `--brass` for link underlines.

## Layout
- Container max-width: 1280px, gutter 24px (mobile) / 48px (desktop)
- Grid: 12-column, 24px gutter
- Breakpoints: 480 / 768 / 880 / 1024 / 1280 / 1536
- Nav collapses to hamburger at 880px

## Components

### Nav
Sticky, paper background (92% opacity + backdrop-filter). Wordmark left, 6 links
right. Mobile: slide-down dropdown (max-height transition, not position:fixed).
Active link: brass-deep color, no underline on mobile.

### Hero
Full-bleed image, 92vh, max 900px. Overlay gradient ink→transparent. Wordmark
and sub-title over image, bottom-anchored.

### Concert row
3-column grid: date (Fraunces) | venue + programme | CTA link. Border-bottom
rule. Hover: pale surface tint.

### Audio player
Custom controls: circular ink play button (44px), track title in Fraunces,
sub-line in muted, time display tabular-numeric. Exclusive playback (pressing one
pauses others).

### Gallery
CSS columns masonry (3 cols, 240px min). Lightbox on click: dark overlay,
full-size image, ESC to close.

### Newsletter form
Dark (ink background) split section. Single email input, inline submit, no border
radius, underline-style input on dark ground.

### Contact form
Underline-only inputs (border-bottom only). Subject select. 2-column layout:
contact info left, form right.

## Motion
- Ease: `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out-quint character)
- Micro (200ms): link underlines, hover states, play button
- Transition (400ms): mobile nav dropdown, page element reveals
- Hero (800ms): initial load reveal
- No scroll-jacking, no parallax, no bounce/elastic
- `prefers-reduced-motion`: all transitions and animations disabled
