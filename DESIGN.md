# Design: Megan Sterling

The locked system for megansterling.com. Every Hallmark run and every new page reads this first, and pages share it. Change it on purpose; the file is the rule.

This is Atelier, refined (December 2026). The layout, the palette and the feel are Atelier's from 94127c9. The refinement raised the contrast, widened the range of weights and sizes, opened the space between sections, and brought over the functional fixes from the Silver Skies build. Silver Skies' colours and faces are gone.

v4 (20 December 2026) kept all of that and changed five things on review: the page scrolls natively (the smooth-scroll library and the photo drift are gone, the reveals are quicker), every home section below the hero became its own ruled block, the home pull quote is gone, the footer is one compact row, and the Emil Kowalski design-engineering audit is applied (`.screens-v4/emil-audit.md`, not in git).

v5 (21 December 2026) brings back v3's bento on the home page, on review ("I liked the bento box layout", "enough space separating everything"). The six sections are tiles again, two to a row, and each tile now names itself with the same heading in the same place, the fix for v3's "I get confused as to what is in each section". Everything else from v4 stays: native scroll and its reveal timings, the compact footer, no home quote, the Emil fixes, true-colour photographs and the Poster hero.

v6 (21 December 2026) turns the bento into a mosaic, on review ("the bento boxes dont have to all share the same height or width", "no boxes that stick out", "a bit less space below the header"). The tiles now differ in width and height and are sized to their content, on one grid with one gap, inside a clean rectangle. The space under the hero drops from 192px to 104px at 1440. The tile look, the headings, the actions on the bottom edge, the motion and the footer are v5's.

v7 (21 December 2026) makes the bento compact, on review ("all the boxes can be smaller so that you can see more of them when scrolling down", "the video one should take up a whole vertical slot or almost all of it", "get rid of the outline of the boxes"). The tiles lose their hairline edge, the gaps and the padding shrink, the tile heads and ledes drop a step, the sleeve and the foyer photograph are smaller, and the film fills its own tall tile below a slim heading band. At 1440 the bento goes from 2151px to 1586px with no upcoming concerts, and from 2059px to 1486px with concerts.

## System
- Genre: editorial
- Shape of the first page: a Poster hero, then a Bento Grid as a mosaic: six tiles of different widths and heights on one 12-column grid, one gap between them, the outline a clean rectangle (Silver Skies and Biography on top, Teaching, Schedule, Listen & Watch and Contact interlocking below), each a paper-2 well with no edge that opens with its own name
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
| Section head (h2) on inner pages | Sentient 200 | `--text-section`, up to 4rem |
| Tile head (h2), one size in every home tile | Sentient 200, line-height 1 | `--text-tile`, `clamp(1.75rem, 1.1vw + 1.25rem, 2.25rem)`, 36px at 1440, 28px at 768 and on phones |
| Press quotes, booking line, teaching lead | Sentient 200 | `--text-display-s`, up to 4rem |
| Tile ledes: artists, the biography intro, the teaching intro, the empty schedule line, the home email | Sentient 200, -0.01em, line-height 1.3 | `--text-lg`, 20px (the email 18 to 20px, never wrapping) |
| Tile reading text: pitches, rows, facts, gig titles and venues | Hanken 400, line-height 1.55; h3 inside tiles in Sentient 400 at `--text-lg` | `--text-ui`, 15px, never smaller (dt labels 15px inside tiles; the sleeve caption keeps the site's 14px caption) |
| Concert day numerals | Sentient 200, -0.04em | `--text-figure`, up to 5rem, beside the month in Hanken 600 at 14px |
| Small serif: h3, wordmark, track and sleeve titles | Sentient 400 | 16 to 26px |
| Body | Hanken 400, line-height 1.6 (prose 1.7) | 16px, leads 18 to 22px |
| Labels, buttons, nav, dt, captions, months | Hanken 600, sentence case, untracked | 14 to 15px |

Every display size stops growing at its 1440 value, so 1920 shows the same type with wider gutters. The big jumps are the concert day numerals beside their small firm month, and each 36px tile head over 15 to 20px reading text. Never one italic word inside a roman heading.

## Space
- Sections: `--section-gap-s` 144px, `--section-gap` 192px, `--section-gap-l` 256px at desktop; 96, 128 and 160 at tablet; 72, 96 and 120 on phones.
- Home bento, all in `styles.css` `:root`:
  - above the bento, under the hero, `--bento-pad-top`: 104px from 1201px up, 88 from 961 to 1200px, 72 from 641 to 960px, 56 on phones;
  - below the bento, before the footer, `--bento-pad-bottom`: 144px (`--section-gap-s`) from 1201px up, 120 from 961 to 1200px, 96 from 641 to 960px, 72 on phones;
  - between tiles, `--bento-gap`, the same value across and down: 24px from 1201px up, 20px from 641 to 1200px, 16px on phones;
  - inside every tile, `--tile-pad`: 32px from 1361px up, 28px from 641 to 1360px, 20px on phones;
  - heading to content, `--tile-head-gap`: 24px (16px on phones); 16px between items in a tile and 12px between paragraphs; 12px rows in the ruled lists, the gigs and the facts; 24px above the actions, which sit on the tile's bottom edge in a 48px row.
- Page openings start 144px below the nav (96px under 60rem).
- Openings without a photograph set the h1 on columns 1 to 10 and step the lead across to columns 7 to 12.
- One column gap everywhere: 32px (16px on phones).

## Home bento
Every tile below the hero uses the same `tile()` in `src/templates/pages.mjs`:
- a paper-2 well with no edge (v7 removed the 1px `--color-rule-soft` outline; paper-2 on paper reads as a block on its own, and body text on it is 14.3:1, captions 7.6:1), square corners, no shadow, `--tile-pad` on every side. Nothing inside a tile is a card: the album sleeve is a plain image with a 1px photo edge, not the matted card stock;
- the tile's name as its h2 in Sentient 200 at `--text-tile`, top left, at the same offset in every tile. No eyebrow and no label above it: the heading names the tile;
- the content, then the actions in one 48px row on the tile's bottom edge.

The mosaic is one CSS grid of 12 columns with `grid-template-areas`. The rules:
- the outline is a rectangle: its left and right edges sit on the container edges, its top and bottom are straight lines;
- every tile edge sits on a grid line, and one gap (`--bento-gap`) runs between all tiles, across and down;
- tiles stretch to fill their areas, and the spans are chosen so their content heights balance. The foyer photograph starts from a 2.39:1 frame (`aspect-ratio: 1280 / 536`) and grows to fill, so the Biography never shows an empty band above its actions; it keeps Megan's face in frame (`object-position: 50% 25%`). The sleeve takes 5 of 12 parts of the Silver Skies tile (324px at 1440);
- Listen & Watch is the one tile shaped differently. Its heading sits in a slim band at the usual offset (the top padding, the 36px head, 24px), and below it the film runs to the tile's left, right and bottom edges and fills whatever height the grid gives the tile, `object-fit: cover` from the centre, at least 15rem. The browse button (44px, ink on card at 19:1) sits on the film's bottom left and the pause button on its bottom right, 16px in, so neither needs a scrim. `home.listen_pitch` no longer renders on home; the field stays in the content and the admin. Under 22.5rem the button moves below the film, outlined, because the two buttons no longer fit side by side;
- the source order is Silver Skies, Biography, Teaching, Schedule, Listen & Watch, Contact, the order the tiles read in when stacked.

From 1361px up (1440 measured, December 2026):

| Band | Columns 1 to 7 or 8 | Columns 8 or 9 to 12 |
| --- | --- | --- |
| Top | Silver Skies on 1 to 8 (`album.title`): the sleeve on the left two thirds with its caption beneath, the artists and the pitch on the right; Listen on all platforms and Tracklist and credits | Biography on 9 to 12 (`biography.eyebrow`): the foyer photograph, the intro lede and its continuation; Read the full biography |
| Below, no upcoming concerts | Teaching on 1 to 7 (the intro, the offerings as ruled rows; Studying with Megan), then Listen & Watch on 1 to 7 over the two lower rows (the looping film filling the tile; Browse recordings & videos on the film) | Schedule on 8 to 12, the tall tile ("No upcoming concerts at this time.", the booking note, "Recent performances" with the last three; See the schedule), then Contact on 8 to 12 (the email, Bookings and Based in as ruled facts; Booking enquiries) |
| Below, concerts coming up | Schedule on 1 to 7 (the next one to three concerts), then Teaching on 1 to 7 over the two lower rows | Listen & Watch on 8 to 12, the tall slot beside Schedule and the top of Teaching, then Contact |

The swap is `.bento__grid:has(#concert-list-home:not([hidden]))`, so it follows main.js when it re-checks the dates in the browser. With concerts the film moves to the right: on the left under Schedule it would get a 2.4:1 strip, the shape the review turned down, while on the right it gets a 533 x 507 tile. The bottom edge is straight in both states (Listen & Watch and Contact with no concerts, Teaching and Contact with concerts).

Measured at 1440 (left, top within the page, width x height):

| Tile | No upcoming concerts | Concerts coming up |
| --- | --- | --- |
| Silver Skies | 64, 1004, 867 x 570 | 64, 1004, 867 x 570 |
| Biography | 955, 1004, 421 x 570 | 955, 1004, 421 x 570 |
| Teaching | 64, 1598, 755 x 442 | 64, 2049, 755 x 442 |
| Schedule | 843, 1598, 533 x 607 | 64, 1598, 755 x 426 |
| Listen & Watch | 64, 2064, 755 x 526 (film 755 x 435) | 843, 1598, 533 x 507 (film 533 x 415) |
| Contact | 843, 2230, 533 x 361 | 843, 2130, 533 x 361 |
| The bento | 1586px tall | 1486px tall |

The outline runs from 64 to 1376 across, the container's own edges. Every shared edge matches to the pixel, and every gap is 24px. No tile shows more than 2px of extra space above its actions.

From 961 to 1360px Silver Skies and the Biography each take the full width (the sleeve and the photograph on a third of the tile, the words on the other two; the photograph at its own 3:2), then the same four tiles interlock on two columns of six with the same swap. Under 960px the tiles stack in the source order with the same gap, the film at 16:9; on phones everything inside a tile is one column, the sleeve at most 15rem and the film square.

The arrangement was picked from four built and measured at 1440 (`.screens-v6/arrangement-*.png`, not in git). The others lost on balance: Silver Skies and Teaching beside Biography and Contact left the film 210px over its frame under them; a two-column stack left 293px empty in Teaching; Silver Skies beside the film balanced but made the record share the top row at equal size and cropped the film to 1.6:1.

`home.closing_quote` and `home.quote_link_label` stay in the content and the admin but do not render on home; the review is on /press.

## Rules that hold on every page
- The slate accent stays under 4% of a screen: link underlines at rest, the drop cap, the current nav item, focus rings. Never a fill.
- Photographs show their true colours: no filter, tint, overlay, blend or duotone, on the page or in the lightbox. Photographs outside the gallery keep a 1px inner edge.
- No eyebrow labels, no tracked capitals, no middle-dot meta strings. Section names in the content files become screen-reader labels.
- Lists are ruled: an ink rule on top, 70% rules between rows.
- The nav bar sits in the page flow and takes its own space; the first photograph starts below it at every width. Past the first screen a pinned copy comes down on scroll up, never while the portrait is on screen.

## Page shapes
- `/` Poster hero: the portrait full-bleed from the bottom of the nav to the bottom of the screen, the name low left in its grey space. Under 60rem the portrait is its own block (3:2, then 1:1 on phones) with the name on paper beneath. Then the bento above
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
- Home tiles are `[data-rise]` blocks: each rises whole, 50ms after its neighbour in source order, once. Tile heads do not split and the rows inside a tile do not rise on their own
- The portrait `[data-hero-photo]`: a clip-path wipe up from the bottom, 0.8s, the image settling from 1.04 to 1. The line and buttons beside the name follow after 0.3s
- Photographs never drift or parallax
- Pages crossfade with a view transition, 240ms
- The mobile menu opens from scale 0.95 at its toggle's corner in 220ms and closes in 180ms. The lightbox opens from 0.95 in 220ms with its backdrop fading in, and closes in 180ms on `animationend`. The pinned nav comes down in 220ms and goes up in 180ms. Exits are about a fifth shorter than entrances
- The home film loops only on screen and pauses on hover, focus or its button
- A boot script adds `html.js-motion` only when reduced motion is off, and removes it after 2.5s if motion.js never starts. Under reduced motion or with scripts off nothing moves and every word shows

## Exports
`assets/css/tokens.css` in this project. Tailwind, DTCG or shadcn blocks are added here on request.
