// Page shell: <head>, skip link, the card-stock nav bar (in the flow, so it never covers a photograph), the footer and scripts.
import { esc, label, dotParts, dims, realUrl } from './helpers.mjs';
import { icon } from './icons.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Cache-busting version for a file under the site root: the first 10 hex characters of its
// SHA-256. Vercel serves assets with a one-year immutable cache, so a hand-kept number that
// is not bumped leaves browsers on the old file. A content hash changes whenever the file does.
const ROOT = new URL('../../', import.meta.url);
const versions = new Map();
export function asset(rel) {
  if (!versions.has(rel)) {
    const hash = createHash('sha256').update(readFileSync(new URL(rel, ROOT))).digest('hex').slice(0, 10);
    versions.set(rel, `${rel}?v=${hash}`);
  }
  return versions.get(rel);
}
// Sentient (Fontshare, Indian Type Foundry) for heads at 200 and 400, Hanken Grotesk (Google Fonts) at 400 and 600.
const FONTS = [
  'https://api.fontshare.com/v2/css?f[]=sentient@200,400&display=swap',
  'https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;600&display=swap',
];
// Motion libraries, vendored from npm (assets/js/vendor/README.md). motion.js does nothing under
// reduced motion, and every page reads in full without any of them.
const MOTION = ['vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js', 'vendor/SplitText.min.js', 'motion.js'];

// Runs before first paint. "js" means scripts run; "js-motion" allows the hidden start states the
// motion script animates from. If motion.js has not started within 2.5 s the class comes off and
// everything shows as it would without scripts.
const BOOT = `<script>(function(d){var c=d.documentElement.classList;c.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches){c.add('js-motion');setTimeout(function(){if(!window.__megMotion)c.remove('js-motion');},2500);}})(document);</script>`;

export function layout(ctx, key, { main, afterMain = '', scripts = [], bodyClass = '' }) {
  const { site } = ctx;
  const seo = site.pages[key];
  const navLinks = site.nav
    .map((n) => `<li><a href="${esc(n.page)}.html"${n.page === key ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`)
    .join('\n          ');
  const footNav = site.nav.map((n) => `<li><a class="link" href="${esc(n.page)}.html">${esc(n.label)}</a></li>`).join('\n            ');
  // Placeholder links (# or empty) are left out until Megan fills them in from the admin.
  const elsewhere = [...(site.socials || []), ...(site.related_links || [])].filter((l) => realUrl(l.url))
    .map((l) => `<li><a class="link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`)
    .join('\n            ');
  const bioLink = key === 'biography' ? '' : `<a class="link" href="biography.html">${esc(label(site.footer_bio_link))}</a>`;
  const og = seo.og_title
    ? `<meta property="og:title" content="${esc(seo.og_title)}">\n<meta property="og:description" content="${esc(seo.og_description)}">\n`
    : '';
  const scriptTags = [...MOTION.map((s) => asset(`assets/js/${s}`)), ...scripts.map(asset), asset('assets/js/main.js')]
    .map((s) => `<script src="${s}" defer></script>`).join('\n');
  const role = dotParts(site.role).map(esc).join('<br>');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(seo.title)}</title>
<meta name="description" content="${esc(seo.description)}">
${og}${BOOT}
<link rel="preconnect" href="https://api.fontshare.com" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FONTS.map((f) => `<link href="${f}" rel="stylesheet">`).join('\n')}
<link rel="icon" type="image/png" href="assets/img/favicon.png">
<link rel="stylesheet" href="${asset('assets/css/styles.css')}">
</head>
<body class="page-${esc(key)}${bodyClass ? ' ' + bodyClass : ''}">

<a class="skip" href="#main">Skip to content</a>

<header class="nav" data-nav>
  <div class="nav__bar" data-nav-bar>
    <a href="index.html" class="wordmark" aria-label="${esc(site.name)}, home">
      <span class="wordmark__name">${esc(site.name)}</span>
      <span class="wordmark__sub">${esc(site.instrument)}</span>
    </a>
    <button class="nav__toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-menu">
      <span class="nav__toggle-open">${icon.menu(20)}<span class="visually-hidden">Open menu</span></span>
      <span class="nav__toggle-close">${icon.x(20)}<span class="visually-hidden">Close menu</span></span>
    </button>
    <nav class="nav__menu" id="site-menu" aria-label="Main">
      <ul class="nav__links">
          ${navLinks}
      </ul>
    </nav>
  </div>
</header>

<main id="main">
${main}
</main>
${afterMain}
<footer class="footer">
  <div class="container">
    <div class="footer__main">
      <div class="footer__who">
        <p class="footer__name">${esc(site.name)}</p>
        <p class="footer__role">${role}</p>
        ${bioLink}
      </div>
      <nav class="footer__col footer__col--site" aria-label="Site">
        <ul>
            ${footNav}
        </ul>
      </nav>
      <div class="footer__col">
        <ul>
            ${elsewhere}
            <li><a class="link" href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
        </ul>
      </div>
      <img class="footer__mouse" src="assets/img/drawing-2-small.png"${dims('assets/img/drawing-2-small.png')} alt="" loading="lazy" decoding="async">
    </div>
    <p class="footer__legal"><span>© <span class="num" data-year>${ctx.year}</span> ${esc(site.copyright_text)}</span> <span>${esc(site.location)}</span></p>
  </div>
</footer>

${scriptTags}
</body>
</html>
`;
}
