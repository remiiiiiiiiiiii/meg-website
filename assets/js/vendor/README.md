# Vendored motion libraries

Copied from the official npm packages (no CDN), so the site works offline and the build copies them into `dist/assets/js/vendor/`.

| File | Package | Version | Licence |
| --- | --- | --- | --- |
| gsap.min.js, ScrollTrigger.min.js, SplitText.min.js | `gsap` (npm) `dist/` | 3.15.1 | GSAP Standard License, free for all use (https://gsap.com/standard-license) |
| lenis.min.js | `lenis` (npm) `dist/` | 1.3.32 | MIT |

To update: `npm pack gsap lenis` in a temp folder, unpack, copy the same files from each `package/dist/`, then bump `JS_V` in `src/templates/layout.mjs`.
