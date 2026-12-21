# Design: Megan Sterling

The locked system for megansterling.com. Every Hallmark run and every new page reads this first, and pages share it. Change it on purpose; the file is the rule.

This is Atelier, refined (December 2026). The layout, the palette and the feel are Atelier's from 94127c9. The refinement raised the contrast, widened the range of weights and sizes, opened the space between sections, and brought over the functional fixes from the Silver Skies build. Silver Skies' colours and faces are gone.

v4 (20 December 2026) kept all of that and changed five things on review: the page scrolls natively (the smooth-scroll library and the photo drift are gone, the reveals are quicker), every home section below the hero became its own ruled block, the home pull quote is gone, the footer is one compact row, and the Emil Kowalski design-engineering audit is applied (`.screens-v4/emil-audit.md`, not in git).

v5 (21 December 2026) brings back v3's bento on the home page, on review ("I liked the bento box layout", "enough space separating everything"). The six sections are tiles again, two to a row, and each tile now names itself with the same heading in the same place, the fix for v3's "I get confused as to what is in each section". Everything else from v4 stays: native scroll and its reveal timings, the compact footer, no home quote, the Emil fixes, true-colour photographs and the Poster hero.

v6 (21 December 2026) turns the bento into a mosaic, on review ("the bento boxes dont have to all share the same height or width", "no boxes that stick out", "a bit less space below the header"). The tiles now differ in width and height and are sized to their content, on one grid with one gap, inside a clean rectangle. The space under the hero drops from 192px to 104px at 1440. The tile look, the headings, the actions on the bottom edge, the motion and the footer are v5's.

v7 (21 December 2026) makes the bento compact, on review ("all the boxes can be smaller so that you can see more of them when scrolling down", "the video one should take up a whole vertical slot or almost all of it", "get rid of the outline of the boxes"). The tiles lose their hairline edge, the gaps and the padding shrink, the tile heads and ledes drop a step, the sleeve and the foyer photograph are smaller, and the film fills its own tall tile below a slim heading band. At 1440 the bento goes from 2151px to 1586px with no upcoming concerts, and from 2059px to 1486px with concerts.

v8 (21 December 2026, a proposal on branch `proposal/landing-simple`, not merged) replaces the bento with a landing page laid out after sooyunkim.com, on Rémi's brief ("not that much text on every section", "how the landing page works", a footer that "is very simple"). Every section says one thing and has one primary action at most: the portrait edge to edge, the biography's first sentence beside the foyer photograph, the film edge to edge, Silver Skies, a sideways row of six videos, the schedule band and a contact block that ends the page. The sitemap footer becomes one line. The home page drops from 253 visible words (main and footer) to 85. Palette, type, nav, motion and every inner page are v7's.

v8.1 (21 December 2026, branch `home/tighten`) tightens that landing page on review ("too little text", "some things are too big as if it was a website for someone visually impaired", "remove the photo in the biography section", the footer mouse and the email "smaller", "a link to the silver skies page"). The home section heads drop from 62px (Silver Skies 97px) to one size, `--text-home-head`, 44px at 1440 and 30px on phones. The biography sentence drops from 28px Sentient 200 to 21px Sentient 400, the empty schedule line from 61px to 21px, the email from 56px to 22px, the name on the portrait from 80px to 71px. The biography becomes a text section without the foyer photograph and gains its second paragraph. The Silver Skies panel gains the players, the short description, the works, the label line and a text link to the album page. The home footer mouse is 72px like every other page.

v8.2 (21 December 2026, branch `perf/images`) is a speed pass. The home film keeps its own 2.39:1 shape on tablets and phones too (it was 16:9 under 60rem and square under 40rem), and phones get a smaller copy of the full frame. Every photograph now comes in WebP copies sized to the layout (see Images), so a phone loads the home page's pictures in about a third of the bytes. On phones the Silver Skies sleeve drops from the full width to 15rem.

v8.3 (21 December 2026, branch `design/mobile`) is a phone pass after an audit (`MOBILE-AUDIT.md` in the OS folder, not in git). Desktop at 60rem and up is unchanged. Under 40rem the home film is left out and never loads (Rémi's call: at 163px high it was too small to be worth 0.68 MB), so the phone cut is gone and Silver Skies follows the biography one section gap below. On touch screens every control reaches 44px through invisible hit slop, the rail arrows give way to swiping, and the open menu closes when focus or a tap goes elsewhere. Phone spacing tightens: 40px between a heading and its content, 40px under a rule, 64px above the first heading of a page, 72px inside the schedule band. Long statements drop from 36px to 28px, the gallery hangs in two columns with 16px gaps, the contact card's padding drops to 40 and 32px, the concert date column narrows to 88px, and the footer links sit on the left. No type grew.

## System
- Genre: editorial
- Shape of the first page: a Poster hero, then a landing page of single-idea sections in turn, picture then calm text: Biography beside a photograph, the film edge to edge, Silver Skies, Listen & Watch as a row of videos, the Schedule band on paper-2, and the contact block that ends the page
- Theme: Atelier (dealt by hand). Limewash paper, a deep warm near-black ink, one slate accent, card stock for anything you could hold
- Axes: light/roman-serif/cool · posture: restrained
- Job: book or enquire first, then listen. The home page ends on the email set large, the nav's outlined Contact is on every screen, and every page ends one click from Contact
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
| Hero name | Sentient 200, tracking -0.03em, line-height 0.95 | `--text-hero`, `clamp(2.75rem, 4.4vw + 0.5rem, 4.75rem)`, 71px at 1440; `clamp(2.5rem, 10vw, 4.5rem)` under 60rem, 40px on phones |
| Page head (h1) | Sentient 200, -0.028em | `--text-display`, `clamp(3rem, 6.2vw + 0.5rem, 6.25rem)`, 97px at 1440 |
| Section head (h2) on inner pages | Sentient 200 | `--text-section`, up to 4rem |
| Every home section head (h2), the Silver Skies title included | Sentient 200, line-height 1.04 | `--text-home-head`, `clamp(1.875rem, 1.5vw + 1.375rem, 2.75rem)`, 44px at 1440, 30px on phones |
| Press quotes, booking line, teaching lead | Sentient 200 | `--text-display-s`, up to 4rem; 28px under 40rem |
| On home: the biography's first sentence, the album's players, the empty schedule line | Sentient 400, line-height 1.4 to 1.45 | `--text-statement` (the home name for `--text-lead`), 21px at 1440, 18px on phones |
| The home email | Sentient 400, never wrapping | `--text-email`, `clamp(1.25rem, 0.4vw + 1rem, 1.5rem)`, 22px at 1440, 20px on phones |
| Concert day numerals | Sentient 200, -0.04em | `--text-figure`, up to 5rem, beside the month in Hanken 600 at 14px |
| Small serif: h3, wordmark, track and sleeve titles | Sentient 400 | 16 to 26px |
| Body | Hanken 400, line-height 1.6 (prose 1.7) | 16px, leads 18 to 22px |
| Labels, buttons, nav, dt, captions, months | Hanken 600, sentence case, untracked | 14 to 15px |

Every display size stops growing at its 1440 value, so 1920 shows the same type with wider gutters. The big jumps are the concert day numerals beside their small firm month, and each 62px home section head over a 28px sentence and a 15px link. Never one italic word inside a roman heading.

## Space
- Sections: `--section-gap-s` 144px, `--section-gap` 192px, `--section-gap-l` 256px at desktop; 96, 128 and 160 at tablet; 72, 96 and 120 on phones.
- Home sections: `--section-gap-s` above and below each calm section (144px at desktop), none around the film, which runs edge to edge; the schedule band has 144px inside it (96px under 60rem); the contact block has 144px above and 96px below.
- Page openings start 144px below the nav (96px under 60rem).
- Openings without a photograph set the h1 on columns 1 to 10 and step the lead across to columns 7 to 12.
- One column gap everywhere: 32px (16px on phones).
- On phones (under 40rem) a heading sits 40px over its content and a ruled block starts 40px under its rule; page openings start 64px below the nav; the schedule band has 72px inside it; the home film is left out, so Silver Skies starts right after the biography's bottom gap.

## Home landing (v8 proposal)
Every section is `src/templates/pages.mjs` `home()`, in this order, and has one heading and one primary action at most:
| Section | Content (fields) | Action |
| --- | --- | --- |
| Hero | the portrait (`site.hero.image`) edge to edge at its own 2560:1494 shape, at most the rest of the first screen, cropped from the bottom only; the name (`site.hero.title`) in Sentient 200 at `--text-hero` (71px at 1440) and `site.hero.subtitle` low left in its grey space | none (the nav's Contact) |
| Biography | a text section, no photograph: `biography.eyebrow` as h2 on columns 1 to 4; on 7 to 12, at most 62ch, `home.intro_lead` in Sentient 400 at `--text-statement`, then `home.intro_continued` in Hanken 400 at 16px | `home.intro_link_label`, a text link |
| Film | `home.listen_video` with `home.listen_poster`, edge to edge at its own 2.39:1 shape (1280 by 536) on tablets and desktop, never cropped. Muted, looping on screen, the pause button on its bottom right. Under 40rem the section is not shown and the film never loads (main.js only loads and plays a film that has a box); Silver Skies follows the biography one section gap below | none |
| Silver Skies | `album.cover` on columns 1 to 6 (under 60rem above the text, at most 28rem wide, and on phones at most 15rem, on the text's left edge); on 8 to 12, at most 52ch and bottom-aligned: `album.title` as h2, `home.album_label` in Hanken 600 at 14px, `album.artists` in Sentient 400 at `--text-statement`, `album.pitch` at 16px, `album.repertoire_summary` split at its middle dots into a ruled list at 14px, then one muted line at 14px with `album.label`, `album.catalogue_number` and "released" with `album.release_date` written out | `home.album_listen_label`, the button to `album.listen_url`, and `home.album_link_label`, a text link to the album page (that link becomes the button when the listen address is a placeholder) |
| Listen & Watch | `home.listen_label`, the first six of `videos.videos` as stills and titles in a sideways rail (3.3 cards at 1440) with previous and next | `home.listen_button_label`, a button to /listen |
| Schedule | a full-bleed paper-2 band: `home.schedule_label` on columns 1 to 5; on 7 to 12 the next concert (day numeral, month, title, venue) or `home.schedule_empty` in Sentient 400 at `--text-statement`. main.js re-checks the date in the browser | `home.schedule_link_label`, a button to /schedule |
| Contact | `contact.heading`, `site.email` in Sentient 400 at `--text-email` (22px at 1440, 20px on phones, never wrapping), `site.socials` as text links; the flute mouse at 72px stands on the footer line below, as on every page | the email |

Fields kept in the content and the admin but no longer on the home page: `home.intro_image`, `home.intro_image_alt`, `home.hero_enquire_label`, `home.hero_listen_label`, `home.listen_pitch`, `home.closing_quote`, `home.quote_link_label`, and the Teaching tile (Teaching stays in the nav).

## Rules that hold on every page
- The slate accent stays under 4% of a screen: link underlines at rest, the drop cap, the current nav item, focus rings. Never a fill.
- Photographs show their true colours: no filter, tint, overlay, blend or duotone, on the page or in the lightbox. Photographs outside the gallery keep a 1px inner edge.
- No eyebrow labels, no tracked capitals, no middle-dot meta strings. Section names in the content files become screen-reader labels.
- Lists are ruled: an ink rule on top, 70% rules between rows.
- The nav bar sits in the page flow and takes its own space; the first photograph starts below it at every width. Past the first screen a pinned copy comes down on scroll up, never while the portrait is on screen.

## Page shapes
- `/` Poster hero: the portrait full-bleed from the bottom of the nav, at its own shape and at most to the bottom of the screen, the name low left in its grey space. Under 60rem the portrait is its own block (3:2, then 1:1 under 40rem) with the name on paper beneath. Then the landing sections above
- `/album`, `/biography`, `/contact`, `/video`: Split. The object on the left (matted print, letterpress card, player), the reading on the right
- `/schedule`, `/teaching`: Stage. A heading beside a photograph, then ruled rows. With no upcoming dates the schedule shows a booking card, then "Recent performances"; the home band says "No upcoming concerts at this time." with one button to the schedule. main.js re-checks every date against today in the browser
- `/listen`, `/discography`, `/gallery`, `/press`: Banner. A heading and a lead, then the list, rail, hang or reviews
- `/gallery`: photographs at their natural shapes down CSS columns, 4 at desktop, 3 under 60rem, 2 under 40rem, each item `break-inside: avoid`

## Images
- The build (`scripts/images.mjs`, sharp) makes WebP copies of every local photograph a page uses, Megan's uploads included: 480, 800, 1200, 1600 and 2400 px wide, never wider than the original, quality 76. The names carry a hash of the photo's bytes (`gallery-04-800.81adc2ce.webp`). The original stays as the `src`.
- Each `<img>` lists its copies in `srcset` with `sizes` set to its width in the layout. The widths live in `SIZES` in `src/templates/helpers.mjs`: the portrait 100vw, the home sleeve on columns 1 to 6, the gallery's four, three and two columns, the opening photograph on columns 8 to 12, the matted prints, the sleeves and the 64px index covers. Change them there when a layout changes.
- The flute mouse has copies at 80, 160 and 240 px for its 72px, with its transparency kept.
- The home portrait is the largest paint: `fetchpriority="high"`, never lazy, and preloaded from the head of the home page with the same `srcset` and `sizes`. Every picture below the first screen is `loading="lazy"`, the gallery lightbox's picture too.
- Film stills from `img.youtube.com` and Spotify covers are left as they are.

## Footer
One line under a 70% hairline, 16px above and below: the copyright (`site.copyright_text`, the year kept current by main.js) on the left; on every page but home, the outside links (`site.socials` and `site.related_links`, placeholders left out) on the right. The flute mouse, 72px wide on every page, stands on the hairline at the right gutter: the bottom of its image is the footer's top edge, and it links to the home page. The home page ends on its own contact block with the links, so its footer line holds the copyright and `site.location` only. `site.footer_blurb`, `site.footer_bio_link` and `site.role` no longer render; the fields stay in the content and the admin. On touch screens the footer links have a 44px hit area, and their lines stay under the words.

## Controls
- Primary: hairline ink outline, transparent, 3px radius, 48px high, Hanken 600. On fine pointers, hover fills ink with paper text over 160ms `ease`. Press scales to 0.97 in 140ms
- Secondary: a text link in Hanken 600 with a slate hairline; on hover (fine pointers only) an ink line slides across it from the left in 220ms and back in 180ms
- Icon buttons: 44px square, hairline rule outline, Lucide icons at stroke 1.5. Over the film the focus ring is card on an ink halo
- Every hover rule sits in `@media (hover: hover) and (pointer: fine)`, so a tap never leaves a fill behind
- On touch screens (`pointer: coarse`) every control is at least 44px: text links, the wordmark and the emails get padding with an equal negative margin, so their look and the layout stay the same; the platform list and the contact links are 44px rows. Links inside a sentence are left as they are. The rail arrows are left out on touch, where the rails swipe and snap with the next card in view
- Dates, times and catalogue numbers use tabular lining figures

## Motion
GSAP 3.15.1 (ScrollTrigger, SplitText), vendored in `assets/js/vendor/`, driven by `assets/js/motion.js`. The page scrolls natively; nothing is tied to the scroll position. Only transform, opacity and clip-path animate, each once, with no bounce.
- Easing: `--ease-out` is `cubic-bezier(0.23, 1, 0.32, 1)`; GSAP uses `power4.out`, its close match. No ease-in anywhere. Hover colour changes use `ease`
- Every scroll reveal starts when the element's top passes 90% of the screen
- Display heads `[data-split]`: lines rise inside a mask, 0.7s, 50ms apart. They split when the fonts are in, or after 800ms at most
- Blocks `[data-rise]` and rows `[data-row]`: fade and a 12px rise, 0.55s, rows 40ms apart, gathered every 50ms
- Home section heads split like every display head; the biography paragraphs, the sleeve, the album text, the video rail, the band's content and the email are `[data-rise]` blocks. The film is the one thing that keeps moving, and only while it is on screen
- The portrait `[data-hero-photo]`: a clip-path wipe up from the bottom, 0.8s, the image settling from 1.04 to 1. The line under the name follows after 0.3s
- Photographs never drift or parallax
- Pages crossfade with a view transition, 240ms
- The mobile menu opens from scale 0.95 at its toggle's corner in 220ms and closes in 180ms. It closes on Escape, on a link, when focus leaves the nav, and on a tap outside it (that tap only closes it). The lightbox opens from 0.95 in 220ms with its backdrop fading in, and closes in 180ms on `animationend`. The pinned nav comes down in 220ms and goes up in 180ms. Exits are about a fifth shorter than entrances
- The home film loads a screen before it arrives, loops only while on screen and pauses only with its button (never on hover, so scrolling past it never freezes it). Phones never load it
- A boot script adds `html.js-motion` only when reduced motion is off, and removes it after 2.5s if motion.js never starts. Under reduced motion or with scripts off nothing moves and every word shows

## Exports
`assets/css/tokens.css` in this project. Tailwind, DTCG or shadcn blocks are added here on request.
