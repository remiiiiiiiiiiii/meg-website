// Page shell: <head>, skip link, the masthead (in the flow, never over a photograph), the footer and scripts.
import { esc, label, dotParts, dims } from './helpers.mjs';
import { icon } from './icons.mjs';

const CSS_V = 60;
const JS_V = 30;
// Erode (display) and Switzer (body and UI), both Fontshare (Indian Type Foundry), one request.
const FONTS = 'https://api.fontshare.com/v2/css?f[]=erode@300&f[]=switzer@400,500&display=swap';
// Motion libraries, vendored from npm (assets/js/vendor/README.md). motion.js does nothing under
// reduced motion, and every page reads in full without any of them.
const MOTION = ['vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js', 'vendor/SplitText.min.js', 'vendor/lenis.min.js', `motion.js?v=${JS_V}`];

// Runs before first paint. "js" means scripts run; "js-motion" allows the hidden start states the
// motion script animates from. If motion.js has not started within 2.5 s the class comes off and
// everything shows as it would without scripts.
const BOOT = `<script>(function(d){var c=d.documentElement.classList;c.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches){c.add('js-motion');setTimeout(function(){if(!window.__megMotion)c.remove('js-motion');},2500);}})(document);</script>`;

export function layout(ctx, key, { main, afterMain = '', scripts = [], bodyClass = '' }) {
  const { site } = ctx;
  const seo = site.pages[key];
  const navLinks = site.nav
    .map((n) => `<li><a href="${esc(n.page)}.html"${n.page === key ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`)
    .join('\n            ');
  const footNav = site.nav.map((n) => `<li><a class="link" href="${esc(n.page)}.html">${esc(n.label)}</a></li>`).join('\n            ');
  const elsewhere = [...site.socials, ...site.related_links]
    .map((l) => `<li><a class="link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`)
    .join('\n            ');
  const bioLink = key === 'biography' ? '' : `<a class="link" href="biography.html">${esc(label(site.footer_bio_link))}</a>`;
  const og = seo.og_title
    ? `<meta property="og:title" content="${esc(seo.og_title)}">\n<meta property="og:description" content="${esc(seo.og_description)}">\n`
    : '';
  const scriptTags = [...MOTION.map((s) => `assets/js/${s}`), ...scripts, `assets/js/main.js?v=${JS_V}`]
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
<link rel="preconnect" href="https://cdn.fontshare.com" crossorigin>
<link href="${FONTS}" rel="stylesheet">
<link rel="icon" type="image/png" href="assets/img/favicon.png">
<link rel="stylesheet" href="assets/css/styles.css?v=${CSS_V}">
</head>
<body class="page-${esc(key)}${bodyClass ? ' ' + bodyClass : ''}">

<a class="skip" href="#main">Skip to content</a>

<header class="masthead" data-nav>
  <div class="masthead__bar" data-nav-bar>
    <div class="container masthead__inner">
      <a href="index.html" class="wordmark" aria-label="${esc(site.name)}, home">${esc(site.name)}<span class="wordmark__sub" aria-hidden="true">${esc(site.instrument)}</span></a>
      <button class="masthead__toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-menu">
        <span class="masthead__toggle-open">Menu${icon.menu(18)}</span>
        <span class="masthead__toggle-close">Close${icon.x(18)}</span>
      </button>
      <nav class="masthead__menu" id="site-menu" aria-label="Main">
        <ul class="masthead__links">
            ${navLinks}
        </ul>
      </nav>
    </div>
  </div>
</header>

<main id="main">
${main}
</main>
${afterMain}
<footer class="footer">
  <div class="container">
    <div class="footer__grid">
      <div class="footer__who">
        <p class="footer__name">${esc(site.name)}</p>
        <p class="footer__role">${role}</p>
        ${bioLink}
      </div>
      <nav class="footer__col" aria-label="Site">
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
    </div>
    <div class="footer__ground"><img class="footer__mouse" src="assets/img/drawing-2-small.png"${dims('assets/img/drawing-2-small.png')} alt="" loading="lazy" decoding="async"></div>
    <p class="footer__legal"><span>© <span data-year>${ctx.year}</span> ${esc(site.copyright_text)}</span> <span>${esc(site.location)}</span></p>
  </div>
</footer>

${scriptTags}
</body>
</html>
`;
}
