# Design: Megan Sterling

The locked system for megansterling.com. Every Hallmark run and every new page reads this first, and pages share it. Change it on purpose; the file is the rule. It replaces the brass and Fraunces system of the first site.

## System
- Genre: editorial
- Shape of the first page: Bento Grid (draw 671796), the work shown as tiles after a Poster hero
- Theme: Atelier (dealt by hand). Limewash paper, umber ink, one slate accent, card stock for anything you could hold
- Axes: light/roman-serif/cool · posture: restrained
- Job: book or enquire first, then listen. "Booking enquiries" is the first button on the home page and every page ends one click from Contact

## Tokens
`assets/css/tokens.css` is the source of truth. The roles:
```css
:root {
  --color-paper: oklch(94.5% 0.010 76);  --color-paper-2: oklch(91.8% 0.013 74);  --color-paper-3: oklch(88% 0.015 72);
  --color-ink: oklch(19% 0.024 52);  --color-ink-2: oklch(31% 0.018 54);  --color-muted: oklch(47% 0.014 60);  --color-rule: oklch(81% 0.011 70);
  --color-accent: oklch(41% 0.075 248);  --color-accent-ink: oklch(96% 0.008 76);  --color-focus: oklch(50% 0.095 248);
  --color-card: oklch(97.6% 0.007 82);  --color-card-edge: oklch(86% 0.012 72);  --color-pencil: oklch(52% 0.010 62);
  --font-display: "Sentient", Georgia, serif;  --font-body: "Hanken Grotesk", system-ui, sans-serif;
  --radius-card: 0;  --radius-pill: 3px;  --rule-hair: 1px;  --shadow-card: four soft umber layers (see tokens.css);
}
```
Sentient comes from Fontshare at weights 300 and 400; Hanken Grotesk from Google Fonts at 400. Three weights in all. The spacing scale, the type scale, the easings and the durations are the scaffold's and live in `tokens.css`. Page-level additions (grain, fibre, the hero name size) sit at the top of `assets/css/styles.css`.

## Rules that hold on every page
- The slate accent stays under 4% of a screen: link underlines, the drop cap, the current nav item, focus rings. Never a fill.
- Photographs keep one treatment: `sepia(0.28) saturate(0.89) contrast(0.94)` and a 1px inner edge.
- No eyebrow labels, no tracked capitals, no middle-dot meta strings. Section names in the content files become screen-reader labels.
- Lists are ruled: an ink rule on top, hairlines between rows.

## Page shapes
- `/` Poster hero (full-bleed portrait, name low left), bento of the work, a pull quote, contact facts
- `/album`, `/biography`, `/contact`, `/video`: Split. The object on the left (matted print, letterpress card, player), the reading on the right
- `/schedule`, `/teaching`: Stage. A heading beside a photograph, then ruled rows. With no upcoming dates the schedule shows a booking card, then "Recent performances"
- `/listen`, `/discography`, `/gallery`, `/press`: Banner. A heading and a lead, then the list, rail, hang or reviews

## Controls
- Primary: hairline ink outline, transparent, 3px radius, 48px high. Hover fills ink with paper text. Press scales to 0.97
- Secondary: a text link with a slate underline, same line height
- Icon buttons: 44px square, hairline rule outline, Lucide icons at stroke 1.5

## Motion
- Character: calm. One reveal (8px rise and fade, 30ms stagger, ease-out 420ms). Menus and the lightbox open from scale 0.95 and close about 25% faster. The home film loops only on screen and pauses on hover, focus or its button. Under reduced motion everything ends at once, and with scripts off every word still shows.

## Exports
`assets/css/tokens.css` in this project. Tailwind, DTCG or shadcn blocks are added here on request.
