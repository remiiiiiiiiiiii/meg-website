# Design: Megan Sterling

The locked system for megansterling.com. Every Hallmark run and every new page reads this first, and pages share it. Change it on purpose; the file is the rule.

This is Atelier, refined (December 2026). The layout, the palette and the feel are Atelier's from 94127c9. The refinement raised the contrast, widened the range of weights and sizes, opened the space between sections, and brought over the scroll motion and the functional fixes from the Silver Skies build. Silver Skies' colours and faces are gone.

## System
- Genre: editorial
- Shape of the first page: Bento Grid (draw 671796), the work shown as tiles after a Poster hero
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
| Section head (h2), and "Get in touch" at display size | Sentient 200 | `--text-section`, up to 4rem |
| Pull quotes, booking line, teaching lead | Sentient 200 | `--text-display-s`, up to 4rem |
| Concert day numerals | Sentient 200, -0.04em | `--text-figure`, up to 5rem, beside the month in Hanken 600 at 14px |
| Small serif: h3, wordmark, track and sleeve titles | Sentient 400 | 16 to 26px |
| Body | Hanken 400, line-height 1.6 (prose 1.7) | 16px, leads 18 to 22px |
| Labels, buttons, nav, dt, captions, months | Hanken 600, sentence case, untracked | 14 to 15px |

Every display size stops growing at its 1440 value, so 1920 shows the same type with wider gutters. The two big jumps are the concert day numerals beside their small firm month, and "Get in touch" set at display size beside facts at 14 to 16px. Never one italic word inside a roman heading.

## Space
- Sections: `--section-gap-s` 144px, `--section-gap` 192px, `--section-gap-l` 256px at desktop; 96, 128 and 160 at tablet; 72, 96 and 120 on phones.
- Page openings start 144px below the nav (96px under 60rem).
- Bento rows are 144px apart, and the tiles leave one empty column between them (album 1 to 6, intro 8 to 12; film 1 to 7, dates 9 to 12).
- Openings without a photograph set the h1 on columns 1 to 10 and step the lead across to columns 7 to 12.
- The pull quote sits on columns 2 to 9 with its byline on 10 to 12, alone on its screen.
- One column gap everywhere: 32px (16px on phones).

## Rules that hold on every page
- The slate accent stays under 4% of a screen: link underlines at rest, the drop cap, the current nav item, focus rings. Never a fill.
- Photographs show their true colours: no filter, tint, overlay, blend or duotone, on the page or in the lightbox. Photographs outside the gallery keep a 1px inner edge.
- No eyebrow labels, no tracked capitals, no middle-dot meta strings. Section names in the content files become screen-reader labels.
- Lists are ruled: an ink rule on top, 70% rules between rows.
- The nav bar sits in the page flow and takes its own space; the first photograph starts below it at every width. Past the first screen a pinned copy comes down on scroll up, never while the portrait is on screen.

## Page shapes
- `/` Poster hero: the portrait full-bleed from the bottom of the nav to the bottom of the screen, the name low left in its grey space. Under 60rem the portrait is its own block (3:2, then 1:1 on phones) with the name on paper beneath. Then the bento of the work, a pull quote, contact facts
- `/album`, `/biography`, `/contact`, `/video`: Split. The object on the left (matted print, letterpress card, player), the reading on the right
- `/schedule`, `/teaching`: Stage. A heading beside a photograph, then ruled rows. With no upcoming dates the schedule shows a booking card, then "Recent performances"; the home tile says "No upcoming concerts at this time." over the three latest rows. main.js re-checks every date against today in the browser
- `/listen`, `/discography`, `/gallery`, `/press`: Banner. A heading and a lead, then the list, rail, hang or reviews
- `/gallery`: photographs at their natural shapes down CSS columns, 4 at desktop, 3 under 60rem, 2 under 40rem, each item `break-inside: avoid`

## Footer
Three columns (name and role, site links, elsewhere), then the flute mouse drawing at 74px standing exactly on the ink rule above the copyright line. The statement line (`footer_blurb`) no longer renders; the field stays in the content and the admin.

## Controls
- Primary: hairline ink outline, transparent, 3px radius, 48px high, Hanken 600. Hover fills ink with paper text. Press scales to 0.97
- Secondary: a text link in Hanken 600 with a slate hairline; on hover (pointer devices only) an ink line slides across it from the left
- Icon buttons: 44px square, hairline rule outline, Lucide icons at stroke 1.5

## Motion
GSAP 3.15.1 (ScrollTrigger, SplitText) and Lenis, vendored in `assets/js/vendor/`, driven by `assets/js/motion.js`. Only transform, opacity and clip-path animate.
- Lenis smooth scroll, lerp 0.09, the native scrollbar kept
- Display heads `[data-split]`: lines rise inside a mask, 0.9s, expo out, 70ms apart, once
- The portrait `[data-hero-photo]`: a clip-path wipe up from the bottom, 1.1s, the image settling from 1.08 to 1
- Photographs `[data-drift]`: drift 6% against the scroll. Never text, never the portrait
- Blocks `[data-rise]` and rows `[data-row]`: fade and an 18px rise, 0.6s, rows 40ms apart, once
- Links slide their underline on hover; buttons press to 0.97; pages crossfade with a view transition (320ms)
- Menus and the lightbox open from scale 0.95 and close about 25% faster. The home film loops only on screen and pauses on hover, focus or its button
- A boot script adds `html.js-motion` only when reduced motion is off, and removes it after 2.5s if motion.js never starts. Under reduced motion or with scripts off nothing moves and every word shows

## Exports
`assets/css/tokens.css` in this project. Tailwind, DTCG or shadcn blocks are added here on request.
