# Design: Megan Sterling

The locked system for megansterling.com, second edition ("Silver Skies Ink", December 2026). Every Hallmark run and every new page reads this first, and pages share it. Change it on purpose; the file is the rule. It replaces the Atelier system (limewash paper, umber ink, sepia photographs), which read as too quiet and too grey.

## System
- Genre: editorial. Hallmark custom run, `redesign: full`.
- Idea: the Silver Skies cover painting (ink and wash by Fan Yan) used as architecture. Paper is the ground, sky and pale sky are laid on as whole sections, type is ink blue, and one vermilion seal marks whatever you can press.
- Axes: light/high-contrast-serif/chromatic-vermilion. Posture: committed.
- Job: book or enquire first, then listen. "Booking enquiries" is the first button on the home page and every page ends one press from Contact.

## Colour
`assets/css/tokens.css` is the source of truth. Values were sampled from `assets/img/silver-skies-cover-no-title.jpg` and set by eye.

| Role | Token | oklch | about |
|---|---|---|---|
| Paper, the 60% | `--color-paper` | 96.6% 0.008 106 | #F4F4ED |
| Ink, all text | `--color-ink` | 24.5% 0.055 263 | #121F3A |
| Ink 2, secondary text | `--color-ink-2` | 33% 0.05 262 | #27354F |
| Sky, full-bleed blocks | `--color-sky` | 77% 0.078 248 | #8DB9E4 |
| Pale sky | `--color-pale` | 94.2% 0.018 248 | #E3EDF8 |
| Deep cobalt, one band a page | `--color-cobalt` | 40.5% 0.13 263 | #21448E |
| Vermilion, clickable only | `--color-accent` | 55% 0.185 31 | #C4331F |
| Vermilion hover | `--color-accent-hover` | 48.5% 0.17 30 | |

- Proportions: paper about 60%, sky and pale sky about 30%, vermilion under 10% and only on the primary button, link underlines, the hover line and the current nav item.
- Cobalt carries paper text (8.3:1) and appears once a page at most: the album band on the home page, the record on /album, the solo record on /discography.
- Ink on paper is 14.8:1, on sky 8:1, on pale sky 13.8:1. Paper on vermilion is 5:1. Vermilion is never text on sky or cobalt (it fails there); on those grounds links keep ink or paper text and only the underline changes.
- Secondary text is `--color-ink-2`, never a grey, so it holds on every tone.
- No gradients anywhere. No filter, overlay, tint, blend or duotone on any photograph, on the page or in the lightbox.
- The paper hue sits at 106 (the painting's paper, faintly green-ivory) rather than a warm cream.

## Type
- Display: Erode, weight 300 only (Fontshare). Headings, the name, statements, figures, row titles.
- Body and UI: Switzer 400 and 500 (Fontshare). One request: `https://api.fontshare.com/v2/css?f[]=erode@300&f[]=switzer@400,500&display=swap`.
- Three weights in all. Sizes sit far apart: the name `--text-name` (68 to 160px), display, section, statement, title, lead, body 17px, small 15px.
- No eyebrows, no tracked capitals, no small caps, no middle-dot strings. Section names in the content files become screen-reader labels.

## Layout
- 12 columns, `minmax(0, 1fr)` tracks, a 1440px container with 56px gutters (24px under 60rem, 16px under 40rem), one 24px column gap.
- Every section is a whole block of one tone, marked in the template with `data-tone="paper | pale | sky"`, or `band--cobalt`.
- Square corners everywhere (`--radius-*: 0`). Lists are ruled: an ink rule on top, a tone rule between rows.

## Chrome
- Masthead: in the page flow at `--nav-h` (88, 72, 64px), so it never sits on a photograph. Wordmark (Erode) left with "Flute" beside it, links right in Switzer 500. On the home page the bar is sky, elsewhere paper. Past the first screen, scrolling up brings a pinned copy down from the top; it never comes down while the hero photograph is on screen. Under 60rem a Menu button opens a full-screen paper panel; without scripts the links wrap under the wordmark.
- Footer: pale sky. Name, role and biography link; the site links; elsewhere and email. The `footer_blurb` statement is no longer rendered (the field stays in the admin). The mouse drawing (`drawing-2-small.png`) is 74px square and its box ends exactly on the top edge of the closing ink rule, so the drawing stands on the line.

## Page compositions
- Home: sky hero with the name in Erode against the grey studio space of the portrait (columns 4 to 12 at 3:2), the one sentence and two actions bottom left; cobalt album band; intro statement with a drifting photograph; sky schedule block (upcoming rows, or the empty statement plus the three most recent performances); the film loop; pale teaching block; the press quote; the contact close.
- Schedule: opening with a photograph, a sky block for dates or the booking statement, the archive with a sticky heading beside the rows.
- Album: cobalt record band, a large numbered tracklist, a pale essay with platforms and credits.
- Biography: text left, portrait right (sticky), a sky facts strip.
- Listen: opening, audio on pale, the films rail, the sleeves rail on sky.
- Discography: opening, the solo record on cobalt, a cover index.
- Gallery: a short opening, then 4, 3 and 2 columns of smaller photographs at their natural shapes, each opening full size in a lightbox.
- Press: opening, each review's quote on a sky band, the review text on paper.
- Teaching: opening with the square photograph, the letter on pale, the offer rows and a button.
- Contact: facts left, the form on a pale panel right. The form posts to `form_endpoint` when set, otherwise opens the visitor's email app.
- Video: the player and details, more films on pale.

## Controls
- One filled button, `.btn`: vermilion, paper text, square, 52px tall, presses to scale 0.97.
- Text links, `.link`: a 35% hairline at rest; on hover a 2px vermilion line slides in from the left in 0.25s and leaves in 0.2s. Prose links are underlined in vermilion.
- Icon buttons: 48px, outlined, fill vermilion on hover. Icons are Lucide at stroke 1.5 (`src/templates/icons.mjs`).
- Focus: a 2px ink ring (paper on cobalt), shown at once.

## Motion
GSAP 3.15.1 (ScrollTrigger, SplitText) and Lenis 1.3.32 are vendored in `assets/js/vendor/` (see its README). `assets/js/motion.js` holds every move; `main.js` holds behaviour.
- The head script adds `html.js`, and `html.js-motion` only when reduced motion is not requested. Every hidden start state sits under `html.js-motion`. If motion.js has not started within 2.5s the class comes off. With scripts off or reduced motion, everything shows at its end state.
- Lenis smooth scroll, lerp 0.09, native scrollbar, stopped while the menu or lightbox is open.
- Headings marked `data-split`: lines rise inside a mask, 0.9s, expo out, 70ms apart, once.
- Hero portrait: clip-path wipe up from the bottom, 1.1s, the image settling from scale 1.08 to 1. The biography portrait uses the same wipe (`data-wipe`).
- Photographs marked `data-drift`: 6% parallax, scrubbed. Never text, never the hero portrait.
- `data-rise` blocks: fade and an 18px rise, 0.6s, at about 15% in view. `data-row` rows: the same, 40ms apart.
- The page ground eases between paper, pale sky and sky over 0.6s as each section reaches the middle of the screen. Cobalt and the footer keep their own solid colour.
- Page changes crossfade with `@view-transition { navigation: auto; }`, off under reduced motion.
- Durations live in tokens: `--dur-in` 600ms, `--dur-out` 480ms (exits 20% faster), `--dur-lines`, `--dur-image`, `--dur-ground`, `--stagger-lines`, `--stagger-rows`. Only transform, opacity and clip-path animate; never `transition: all`.

## Changing things
- Bump `CSS_V` or `JS_V` in `src/templates/layout.mjs` after editing a stylesheet or script: asset URLs are cached as immutable.
- Run `node ~/.claude/skills/hallmark/scripts/sloplint.mjs dist --render` after `npm run build`. The stamp at the top of `assets/css/styles.css` records every waiver and why.
