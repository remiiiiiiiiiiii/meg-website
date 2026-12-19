// Page shell: <head>, skip link, nav, footer and scripts.
import { esc } from './helpers.mjs';

const CSS_V = 41;
const JS_V = 10;
const FONTS = 'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Fraunces:opsz,ital,wght@9..144,0,300;9..144,0,400;9..144,0,500;9..144,1,300;9..144,1,400&family=Inter:wght@400;500;600&display=swap';

export function layout(ctx, key, { main, afterMain = '', scripts = [] }) {
  const { site } = ctx;
  const seo = site.pages[key];
  const nav = site.nav.map((n) => `<li><a href="${esc(n.page)}.html">${esc(n.label)}</a></li>`).join('\n        ');
  const footNav = site.nav.map((n) => `<li><a href="${esc(n.page)}.html">${esc(n.label)}</a></li>`).join('\n          ');
  const elsewhere = [...site.socials, ...site.related_links]
    .map((l) => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a></li>`).join('\n          ');
  const bioLink = key === 'biography' ? '' : `\n        <a class="footer__bio-link" href="biography.html">${esc(site.footer_bio_link)}</a>`;
  const og = seo.og_title
    ? `<meta property="og:title" content="${esc(seo.og_title)}">\n<meta property="og:description" content="${esc(seo.og_description)}">\n`
    : '';
  const scriptTags = [...scripts, `assets/js/main.js?v=${JS_V}`].map((s) => `<script src="${s}" defer></script>`).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(seo.title)}</title>
<meta name="description" content="${esc(seo.description)}">
<meta name="theme-color" content="#F6F2EC">
${og}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS}" rel="stylesheet">
<link rel="stylesheet" href="assets/css/styles.css?v=${CSS_V}">
</head>
<body>

<a class="skip-link" href="#main">Skip to content</a>

<header class="nav" data-nav>
  <div class="container nav__inner">
    <a href="index.html" class="wordmark" aria-label="${esc(site.name)}, home">
      ${esc(site.name)}
      <span class="wordmark__sub">${esc(site.instrument)}</span>
    </a>
    <button class="nav__toggle" data-nav-toggle aria-label="Open menu" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M3 7h18M3 12h18M3 17h18"/>
      </svg>
    </button>
    <nav>
      <ul class="nav__links">
        ${nav}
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
    <div class="footer__top">
      <div>
        <span class="footer__wordmark">${esc(site.name)}
          <small>${esc(site.role)}</small>
        </span>
        <p class="text-muted" style="max-width:340px;margin-top:1rem;">${esc(site.footer_blurb)}</p>${bioLink}
      </div>
      <div class="footer__col">
        <h4>Site</h4>
        <ul>
          ${footNav}
        </ul>
      </div>
      <div class="footer__col">
        <h4>Elsewhere</h4>
        <ul>
          ${elsewhere}
        </ul>
      </div>
    </div>
    <div class="footer__bottom">
      <span>© <span data-year>${ctx.year}</span> ${esc(site.copyright_text)}</span>
      <img class="footer__drawing-2" src="assets/img/drawing-2.png" alt="" aria-hidden="true">
      <span>${esc(site.location)}</span>
    </div>
  </div>
</footer>

${scriptTags}
</body>
</html>
`;
}
