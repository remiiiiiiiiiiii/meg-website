# Design: Megan Sterling

The locked system for megansterling.com. Every Hallmark run and every new page reads this first, and pages share it. Change it on purpose; the file is the rule.

This is Atelier, refined (December 2026). The layout, the palette and the feel are Atelier's from 94127c9. The refinement raised the contrast, widened the range of weights and sizes, opened the space between sections, and brought over the functional fixes from the Silver Skies build. Silver Skies' colours and faces are gone.

v4 (20 December 2026) kept all of that and changed five things on review: the page scrolls natively (the smooth-scroll library and the photo drift are gone, the reveals are quicker), every home section below the hero is its own ruled block, the home pull quote is gone, the footer is one compact row, and the Emil Kowalski design-engineering audit is applied (`.screens-v4/emil-audit.md`, not in git).

## System
- Genre: editorial
- Shape of the first page: a Poster hero, then Ruled Blocks: one block per section (Silver Skies, Biography, Listen & Watch, Schedule, Teaching, Contact), each under an ink rule and its own heading, on alternating paper and paper-2
- Theme: Atelier (dealt by hand). Limewash paper, a deep warm near-black ink, one slate accent, card stock for anything you could hold
- Axes: light/roman-serif/cool · posture: restrained
- Job: book or enquire first, then listen. "Booking enquiries" is the first button on the home page and every page ends one click from Contact
- Hallmark depth: restyle. Atelier's layout and Megan's words are kept; the system is refined

## Tokens
`assets/css/tokens.css` is the source of truth. The roles:
```css
:root {
  --color-paper: oklch(96.4% 0.007 80);   --color-paper-2: oklch(93.4% 0.010 78);  --color-paper-3: oklch(90.4% 0.012 76);
  --color-ink: oklch(14.5% 0.014 52);     --color-ink-2: oklch(22% 0.014 54);      --color-muted: oklch(40% 0.012 60);
  --color-rule: oklch(70% 0.012 70);      --color-rule-soft: oklch(80% 0.010 72);
  --color-accent: oklch(35% 0.080 250);   --color-accent-ink: oklch(97% 0.006 80); --color-focus: oklch(44% 0.120 250);
  --color-card: oklch(98.6% 0.005 84);    --color-card-edge: oklch(80% 0.010 72);  --color-pencil: oklch(42% 0.010 62);
  --font-display: "Sentient", Georgia, serif;  --font-body: "Hanken Grotesk", system-ui, sans-serif;
  --display-weight: 200; --serif-small: 400; --body-weight: 400; --ui-weight: 600;
  --radius-card: 0;  --radius-pill: 3px;  --rule-hair: 1px;
}
```

What changed from Atelier: the ink went from L 19% to 14.5% and body text from 31% to 22%; the paper went from L 94.5% chroma 0.010 to 96.4% chroma 0.007 (lighter, less muddy, still warm); the slate accent went from 41% to 35%; rules went from 81% to 70%, so they read as lines; the grain under the paper dropped from 16% multiply to 6% and now sits beneath the page, never over a photograph. No hue was added and there is no dark band.

### Contrast on paper (WCAG 2)
| Pair | Ratio |
| --- | --- |
| Heading ink on paper | 17.9:1 |
| Body (ink-2) on paper | 15.6:1 |
| Body on paper-2 wells | 14.3:1 |
| Secondary (muted) on paper | 8.3:1 |
| Secondary on paper-2 wells | 7.6:1 |
| Pencil on card stock | 8.2:1 |
| Slate accent on paper | 10.2:1 |
| Focus ring on paper | 7.0:1 |
| Rule on paper | 2.4:1 |

## Type
Two families, four weights, loaded and nothing else: Sentient 200 and 400 from Fontshare, Hanken Grotesk 400 and 600 from Google Fonts.

| Role | Face and weight | Size |
| --- | --- | --- |
| Hero name | Sentient 200, tracking -0.035em, line-height 0.9 | `clamp(4.5rem, 10.4vw, 9.5rem)`, 150px at 1440 |
| Page head (h1) | Sentient 200, -0.028em | `--text-display`, `clamp(3rem, 6.2vw + 0.5rem, 6.25rem)`, 97px at 1440 |
| Section head (h2), one size on every home block | Sentient 200 | `--text-section`, up to 4rem |
| Press quotes, booking line, teaching lead | Sentient 200 | `--text-display-s`, up to 4rem |
| Block ledes: artists, the biography intro, the empty schedule line, the home email | Sentient 200, -0.012em, line-height 1.25 | `--text-2xl`, 31px |
| Concert day numerals | Sentient 200, -0.04em | `--text-figure`, up to 5rem, beside the month in Hanken 600 at 14px |
| Small serif: h3, wordmark, track and sleeve titles | Sentient 400 | 16 to 26px |
| Body | Hanken 400, line-height 1.6 (prose 1.7) | 16px, leads 18 to 22px |
| Labels, buttons, nav, dt, captions, months | Hanken 600, sentence case, untracked | 14 to 15px |

Every display size stops growing at its 1440 value, so 1920 shows the same type with wider gutters. The big jumps are the concert day numerals beside their small firm month, and each 64px block head over 16 to 22px reading text. Never one italic word inside a roman heading.

## Space
- Sections: `--section-gap-s` 144px, `--section-gap` 192px, `--section-gap-l` 256px at desktop; 96, 128 and 160 at tablet; 72, 96 and 120 on phones.
- Home blocks: `--block-pad` (the same as `--section-gap-s`) above and below every block, 24px from the ink rule to the heading, 64px from the heading to the content (40px under 60rem), 40px between rows of content, 24px between stacked items in a column and 40px above a row of actions. No other gaps.
- Page openings start 144px below the nav (96px under 60rem).
- Openings without a photograph set the h1 on columns 1 to 10 and step the lead across to columns 7 to 12.
- One column gap everywhere: 32px (16px on phones).

## Home blocks
Every section below the hero uses the same `block()` in `src/templates/pages.mjs`:
- an ink rule across the container, then the section's name as an h2 in Sentient 200 at `--text-section` (64px at 1440), flush left on column 1. No eyebrow and no label above it: the heading names the section;
- the content on the 12-column grid: `block__a` on columns 1 to 5, `block__b` on 7 to 12, `block__full` across all twelve. Column 6 stays empty, so every left edge sits on line 1 or line 7;
- columns align at their tops; captions sit under the thing they caption, on its left edge;
- tones alternate: Silver Skies on paper, Biography on paper-2, Listen & Watch on paper, Schedule on paper-2, Teaching on paper, Contact on paper-2. No new hue.

| Block | Heading (content field) | Columns 1 to 5 | Columns 7 to 12 |
| --- | --- | --- | --- |
| Silver Skies | `album.title` | the matted cover print, its caption beneath | artists (Sentient 200, 31px), the pitch as a lead, Listen and Tracklist |
| Biography | `biography.eyebrow` | the intro lead (Sentient 200, 31px), the continuation, the biography link | the foyer photograph, 3:2 |
| Listen & Watch | `home.listen_label` | the pitch and the Browse button, under the film | (the film runs across all twelve columns above) |
| Schedule | `home.schedule_label` | "No upcoming concerts" and the booking note when the list is empty, the schedule link | the next three concerts, or "Recent performances" and the last three |
| Teaching | `teaching.eyebrow` | the intro as a lead and the teaching link | the offerings as ruled rows, title and detail |
| Contact | `contact.eyebrow` | the email in Sentient 200 and Booking enquiries | Bookings and Based in as ruled facts |

`home.closing_quote` and `home.quote_link_label` stay in the content and the admin but no longer render on home; the review is on /press.

## Rules that hold on every page
- The slate accent stays under 4% of a screen: link underlines at rest, the drop cap, the current nav item, focus rings. Never a fill.
- Photographs show their true colours: no filter, tint, overlay, blend or duotone, on the page or in the lightbox. Photographs outside the gallery keep a 1px inner edge.
- No eyebrow labels, no tracked capitals, no middle-dot meta strings. Section names in the content files become screen-reader labels.
- Lists are ruled: an ink rule on top, 70% rules between rows.
- The nav bar sits in the page flow and takes its own space; the first photograph starts below it at every width. Past the first screen a pinned copy comes down on scroll up, never while the portrait is on screen.

## Page shapes
- `/` Poster hero: the portrait full-bleed from the bottom of the nav to the bottom of the screen, the name low left in its grey space. Under 60rem the portrait is its own block (3:2, then 1:1 on phones) with the name on paper beneath. Then the six ruled blocks above
- `/album`, `/biography`, `/contact`, `/video`: Split. The object on the left (matted print, letterpress card, player), the reading on the right
- `/schedule`, `/teaching`: Stage. A heading beside a photograph, then ruled rows. With no upcoming dates the schedule shows a booking card, then "Recent performances"; the home tile says "No upcoming concerts at this time." over the three latest rows. main.js re-checks every date against today in the browser
- `/listen`, `/discography`, `/gallery`, `/press`: Banner. A heading and a lead, then the list, rail, hang or reviews
- `/gallery`: photographs at their natural shapes down CSS columns, 4 at desktop, 3 under 60rem, 2 under 40rem, each item `break-inside: avoid`

## Footer
One row on the 12-column grid, 64px below the footer's top rule: the name in Sentient 400 at 25px with the role and the biography link on columns 1 to 4, the site links in two columns on 5 to 8, elsewhere and the email on 9 to 11, and the flute mouse drawing at 74px in column 12, its bottom edge exactly on the ink rule above the copyright line. 310px tall at 1440 (648px before v4). Under 60rem the name goes full width and the two link lists share the row; on phones they stack. The statement line (`footer_blurb`) does not render; the field stays in the content and the admin.

## Controls
- Primary: hairline ink outline, transparent, 3px radius, 48px high, Hanken 600. On fine pointers, hover fills ink with paper text over 160ms `ease`. Press scales to 0.97 in 140ms
- Secondary: a text link in Hanken 600 with a slate hairline; on hover (fine pointers only) an ink line slides across it from the left in 220ms and back in 180ms
- Icon buttons: 44px square, hairline rule outline, Lucide icons at stroke 1.5. Over the film the focus ring is card on an ink halo
- Every hover rule sits in `@media (hover: hover) and (pointer: fine)`, so a tap never leaves a fill behind. On touch screens the small text links in the footer, the platform list and the contact links are 44px rows
- Dates, times and catalogue numbers use tabular lining figures

## Motion
GSAP 3.15.1 (ScrollTrigger, SplitText), vendored in `assets/js/vendor/`, driven by `assets/js/motion.js`. The page scrolls natively; nothing is tied to the scroll position. Only transform, opacity and clip-path animate, each once, with no bounce.
- Easing: `--ease-out` is `cubic-bezier(0.23, 1, 0.32, 1)`; GSAP uses `power4.out`, its close match. No ease-in anywhere. Hover colour changes use `ease`
- Every scroll reveal starts when the element's top passes 90% of the screen
- Display heads `[data-split]`: lines rise inside a mask, 0.7s, 50ms apart. They split when the fonts are in, or after 800ms at most
- Blocks `[data-rise]` and rows `[data-row]`: fade and a 12px rise, 0.55s, rows 40ms apart, gathered every 50ms
- The portrait `[data-hero-photo]`: a clip-path wipe up from the bottom, 0.8s, the image settling from 1.04 to 1. The line and buttons beside the name follow after 0.3s
- Photographs never drift or parallax
- Pages crossfade with a view transition, 240ms
- The mobile menu opens from scale 0.95 at its toggle's corner in 220ms and closes in 180ms. The lightbox opens from 0.95 in 220ms with its backdrop fading in, and closes in 180ms on `animationend`. The pinned nav comes down in 220ms and goes up in 180ms. Exits are about a fifth shorter than entrances
- The home film loops only on screen and pauses on hover, focus or its button
- A boot script adds `html.js-motion` only when reduced motion is off, and removes it after 2.5s if motion.js never starts. Under reduced motion or with scripts off nothing moves and every word shows

## Exports
`assets/css/tokens.css` in this project. Tailwind, DTCG or shadcn blocks are added here on request.
