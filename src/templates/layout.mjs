// Page shell: <head>, skip link, floating nav bar, statement footer and scripts.
import { esc, label, dotParts, dims } from './helpers.mjs';
import { icon } from './icons.mjs';

const CSS_V = 51;
const JS_V = 21;
// Sentient (Fontshare, Indian Type Foundry) for heads, Hanken Grotesk (Google Fonts) for reading.
const FONTS = [
  'https://api.fontshare.com/v2/css?f[]=sentient@300,400&display=swap',
  'https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400&display=swap',
];

export function layout(ctx, key, { main, afterMain = '', scripts = [], bodyClass = '' }) {
  const { site } = ctx;
  const seo = site.pages[key];
  const navLinks = site.nav
    .map((n) => `<li><a href="${esc(n.page)}.html"${n.page === key ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`)
    .join('\n          ');
  const footNav = site.nav.map((n) => `<li><a href="${esc(n.page)}.html">${esc(n.label)}</a></li>`).join('\n            ');
  const elsewhere = [...site.socials, ...site.related_links]
    .map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`)
    .join('\n            ');
  const bioLink = key === 'biography' ? '' : `<a class="link" href="biography.html">${esc(label(site.footer_bio_link))}</a>`;
  const og = seo.og_title
    ? `<meta property="og:title" content="${esc(seo.og_title)}">\n<meta property="og:description" content="${esc(seo.og_description)}">\n`
    : '';
  const scriptTags = [...scripts, `assets/js/main.js?v=${JS_V}`].map((s) => `<script src="${s}" defer></script>`).join('\n');
  const role = dotParts(site.role).map(esc).join('<br>');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(seo.title)}</title>
<meta name="description" content="${esc(seo.description)}">
${og}<script>document.documentElement.classList.add('js');</script>
<link rel="preconnect" href="https://api.fontshare.com" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FONTS.map((f) => `<link href="${f}" rel="stylesheet">`).join('\n')}
<link rel="icon" type="image/png" href="assets/img/favicon.png">
<link rel="stylesheet" href="assets/css/styles.css?v=${CSS_V}">
</head>
<body class="page-${esc(key)}${bodyClass ? ' ' + bodyClass : ''}">

<a class="skip" href="#main">Skip to content</a>

<header class="nav" data-nav>
  <div class="nav__bar">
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
    <p class="footer__statement">${esc(site.footer_blurb)}</p>
    <div class="footer__cols">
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
            <li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
        </ul>
      </div>
      <img class="footer__mouse" src="assets/img/drawing-2-small.png"${dims('assets/img/drawing-2-small.png')} alt="" loading="lazy" decoding="async">
    </div>
    <p class="footer__legal"><span>© <span data-year>${ctx.year}</span> ${esc(site.copyright_text)}</span> <span>${esc(site.location)}</span></p>
  </div>
</footer>

${scriptTags}
</body>
</html>
`;
}
