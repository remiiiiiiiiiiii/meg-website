// One render function per page. Each returns a full HTML string.
import { esc, md, mdi, longDate, ext } from './helpers.mjs';
import { layout } from './layout.mjs';
import { homeConcerts, schedConcerts, discCard, videoCard, carouselControls, venueLine } from './parts.mjs';

const pageHeader = (eyebrow, heading, intro, { reveal = false, w = 560, introRaw = false } = {}) => `
  <section class="page-header">
    <div class="container">
      <span class="eyebrow${reveal ? ' reveal' : ''}">${esc(eyebrow)}</span>
      <h1${reveal ? ' class="reveal"' : ''}>${esc(heading)}</h1>
      ${intro ? `<p class="text-muted${reveal ? ' reveal' : ''}" style="max-width:${w}px;margin-top:1rem;">${introRaw ? intro : esc(intro)}</p>` : ''}
    </div>
  </section>
`;

// ---------------------------------------------------------------- home
export function home(ctx) {
  const { site, home: h, album, videos } = ctx;
  const hero = site.hero;
  const main = `
  <!-- HERO — full-bleed photograph. -->
  <section class="hero">
    <img class="hero__media" src="${esc(hero.image)}" alt="${esc(hero.alt)}" loading="eager" fetchpriority="high">
    <div class="hero__overlay"></div>
    <span class="hero__scroll" aria-hidden="true">
      <svg viewBox="0 0 14 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="7" y1="0" x2="7" y2="15" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <polyline points="2.5,10.5 7,16 11.5,10.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </span>
  </section>

  <!-- Hero identity — fixed-position title overlay. -->
  <div class="hero-identity">
    <div class="container">
      <h1 class="hero__wordmark">${esc(hero.title)}</h1>
      <span class="hero__sub">${esc(hero.subtitle)}</span>
    </div>
  </div>

  <!-- INTRO -->
  <section class="intro">
    <div class="container">
      <div class="intro__body">
        <p class="intro__lead reveal">
          ${esc(h.intro_lead)}
        </p>

        <p class="intro__continued reveal">
          ${esc(h.intro_continued)}
        </p>

        <p class="intro__more reveal">
          <a class="link-arrow" href="biography.html">${esc(h.intro_link_label)}</a>
        </p>
      </div>
    </div>
  </section>

  <!-- ALBUM -->
  <section class="album-stack" aria-label="${esc(album.title)}, ${esc(album.eyebrow.toLowerCase())}">
    <div class="container">
      <div class="album-stack__grid">

        <figure class="album-stack__cover reveal">
          <img src="${esc(album.cover)}" alt="${esc(album.cover_alt)}" loading="lazy">
        </figure>

        <div class="album-stack__card reveal">
          <div class="album-stack__card-top">
            <span class="section-label">${esc(h.album_label)}</span>
            <p class="album-stack__pitch">
              ${esc(album.pitch)}
            </p>
          </div>

          <div class="album-stack__card-bottom">
            <span class="album-stack__release">Released ${esc(longDate(album.release_date))}</span>
            <div class="album-stack__actions">
              <a class="album-stack__btn" href="${esc(album.listen_url)}" target="_blank" rel="noopener">${esc(h.album_listen_label)}</a>
              <a class="album-stack__link" href="album.html">${esc(h.album_link_label)}</a>
            </div>
          </div>
        </div>

      </div>
    </div>
  </section>

  <!-- Schedule -->
  <section class="section section--compact">
    <div class="container">
      <header class="section-label-bar reveal">
        <span class="section-label">${esc(h.schedule_label)}</span>
        <a class="link-arrow" href="schedule.html">${esc(h.schedule_link_label)}</a>
      </header>

      <ul class="concert-list stagger" id="concert-list-home" data-limit="3">
      ${homeConcerts(ctx.concerts.concerts, ctx.today, h.schedule_empty)}
      </ul>
    </div>
  </section>

  <!-- Listen — full-bleed video background, single CTA. -->
  <section class="listen-video" aria-label="Listen and watch">
    <video class="listen-video__media"
           autoplay muted loop playsinline preload="metadata"
           poster="${esc(h.listen_poster)}"
           aria-hidden="true">
      <source src="${esc(h.listen_video)}" type="video/mp4">
    </video>
    <div class="listen-video__overlay" aria-hidden="true"></div>

    <div class="container listen-video__content">
      <span class="section-label section-label--light reveal">${esc(h.listen_label)}</span>
      <p class="listen-video__pitch reveal">
        ${esc(h.listen_pitch)}
      </p>
      <a class="btn-cta reveal" href="listen.html">${esc(h.listen_button_label)}</a>
    </div>
  </section>

  <!-- Closing pull-quote -->
  <section class="closing-quote">
    <div class="container">
      <figure class="closing-quote__figure reveal">
        <span class="closing-quote__mark" aria-hidden="true">&ldquo;</span>
        <blockquote class="closing-quote__text">
          ${esc(h.closing_quote.text)}
        </blockquote>
        <figcaption class="closing-quote__attr">
          <span class="closing-quote__author">${esc(h.closing_quote.author)}</span>
          <span class="closing-quote__source">${esc(h.closing_quote.source)}</span>
        </figcaption>
      </figure>
    </div>
  </section>
`;
  return layout(ctx, 'home', { main });
}

// ---------------------------------------------------------------- album
export function album(ctx) {
  const a = ctx.album;
  const main = `
  <section class="container">
    <div class="album-hero">

      <div class="album-cover" aria-label="${esc(a.title)} album cover">
        <img src="${esc(a.cover)}"
             alt="${esc(a.cover_alt)}"
             loading="eager">
      </div>

      <div class="album-meta">
        <span class="eyebrow">${esc(a.eyebrow)}</span>
        <h1 class="album-meta__title">${esc(a.title)}</h1>
        <p class="album-meta__artists">${esc(a.artists)}</p>
        <p class="album-meta__label">
          ${esc(a.label)} · Released ${esc(longDate(a.release_date))}
        </p>

        <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-bottom:1.5rem;">
          <a class="btn btn--primary" href="${esc(a.listen_url)}" target="_blank" rel="noopener">${esc(a.listen_label)}</a>
          <a class="btn" href="${esc(a.buy_url)}" target="_blank" rel="noopener">${esc(a.buy_label)}</a>
        </div>

        <div class="streaming-grid" aria-label="Listen on streaming platforms">
          ${a.streaming.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)}</a>`).join('\n          ')}
        </div>

        <ol class="tracklist" aria-label="Tracklist">
          ${a.tracklist.map((t) => `<li>
            <div>
              <span class="tracklist__title">${esc(t.title)}</span>
              <span class="tracklist__composer">${esc(t.composer)}</span>
            </div>
          </li>`).join('\n          ')}
        </ol>

        <dl class="album-credits">
          ${a.credits.map((c) => `<dt>${esc(c.role)}</dt>\n          <dd>${esc(c.name)}</dd>`).join('\n          ')}
        </dl>
      </div>

    </div>
  </section>

  <hr class="divider">

  <section class="section">
    <div class="container reading text-center">
      <span class="eyebrow">${esc(a.about_eyebrow)}</span>
      <h2>${esc(a.about_heading)}</h2>
      ${md(a.about_text)}
      <p class="mt-lg"><a class="link-arrow" href="listen.html">${esc(a.about_link_label)}</a></p>
    </div>
  </section>
`;
  return layout(ctx, 'album', { main });
}

// ---------------------------------------------------------------- biography
export function biography(ctx) {
  const b = ctx.biography;
  const main = `${pageHeader(b.eyebrow, b.heading, b.subheading, { reveal: true })}
  <section class="section section--first">
    <div class="container">

      <div class="bio-portrait-layout">

        <aside class="bio-portrait-layout__side">
          <figure class="bio-portrait-figure reveal">
            <img src="${esc(b.portrait)}"
                 alt="${esc(b.portrait_alt)}"
                 loading="lazy">
            <figcaption>${esc(b.portrait_credit)}</figcaption>
          </figure>
        </aside>

        <div class="bio-portrait-layout__body reveal">
          ${md(b.body)}
        </div>

      </div>

      <div class="text-center mt-xl">
        <a class="btn btn--primary" href="contact.html">${esc(b.cta_label)}</a>
      </div>

    </div>
  </section>
`;
  return layout(ctx, 'biography', { main });
}

// ---------------------------------------------------------------- schedule
export function schedule(ctx) {
  const c = ctx.concerts;
  const main = `${pageHeader(c.eyebrow, c.heading, mdi(c.intro), { reveal: true, introRaw: true })}
  <section class="section section--first">
    <div class="container" style="max-width:860px;">

      <ul class="sched-list stagger" id="concert-list-full">
        ${schedConcerts(c.concerts, ctx.today, c)}
      </ul>

      <details class="sched-past" style="margin-top:1rem;">
        <summary>${esc(c.archive_heading)}</summary>
        <ul class="sched-list">
          ${c.archive.map((x) => `<li class="sched-item">
            <span class="sched-date">${esc(x.date_text)}</span>
            <div class="sched-body">
              <p class="sched-title">${esc(x.title)}</p>
              <p class="sched-meta">${esc(x.venue)}</p>
              <a class="sched-link" href="${esc(x.url)}"${ext(x.url)}>${esc(x.cta)}</a>
            </div>
          </li>`).join('\n          ')}
        </ul>
      </details>

      <p style="margin-top:3rem;" class="reveal">
        <a class="btn btn--primary" href="contact.html">${esc(c.booking_label)}</a>
      </p>

    </div>
  </section>
`;
  return layout(ctx, 'schedule', { main });
}

// ---------------------------------------------------------------- listen
export function listen(ctx) {
  const r = ctx.recordings, v = ctx.videos;
  const main = `${pageHeader(r.listen.eyebrow, r.listen.heading, mdi(r.listen.intro), { reveal: true, w: 620, introRaw: true }).replace(/(\n    <\/div>\n  <\/section>\n)$/, `
      <div class="streaming">
        ${r.streaming_links.map((s) => `<a href="${esc(s.url)}" rel="noopener"${/^https?:/.test(s.url) ? ' target="_blank"' : ''}>${esc(s.label)}</a>`).join('\n        ')}
      </div>
$1`)}
  <!-- Audio selections -->
  <section class="section section--first">
    <div class="container">

      <div class="section-header reveal">
        <span class="eyebrow">${esc(r.audio_eyebrow)}</span>
        <h2>${esc(r.audio_heading)}</h2>
        <p>${esc(r.audio_intro)}</p>
      </div>

      <div class="audio-list stagger">
        ${r.audio.map((a) => `<div class="audio-row reveal" data-audio>
          <button class="audio-row__play" data-audio-play aria-label="Play"></button>
          <div>
            <p class="audio-row__title">${esc(a.title)}</p>
            <span class="audio-row__sub">${esc(a.detail)}</span>
          </div>
          <span class="audio-row__time">— : —</span>
          <audio preload="none" src="${esc(a.file)}"></audio>
        </div>`).join('\n\n        ')}
      </div>

      <p class="text-muted mt-xl" style="font-size:0.85rem;">${esc(r.audio_footnote)}</p>

    </div>
  </section>

  <hr class="divider">

  <!-- Video carousel -->
  <section class="section section--carousel">
    <div class="container">
      <div class="section-header reveal" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;max-width:none;margin-bottom:1.75rem;">
        <div>
          <span class="eyebrow">${esc(v.eyebrow)}</span>
          <h2 style="margin-bottom:0;">${esc(v.heading)}</h2>
        </div>
        ${carouselControls}
      </div>
    </div>

    <div class="vc-track" data-vc-track>
      ${v.videos.map(videoCard).join('\n      ')}
    </div>
  </section>

  <hr class="divider">

  <!-- Discography — Hong Kong Philharmonic catalogue -->
  <section class="section">
    <div class="container">

      <div class="section-header reveal">
        <span class="eyebrow">${esc(r.orchestral_eyebrow)}</span>
        <h2>${esc(r.orchestral_heading)}</h2>
        <p>${esc(r.orchestral_intro)}</p>
      </div>

      <div class="disc-grid stagger">

        ${r.orchestral.map((a) => discCard(a, r.orchestral_credit)).join('\n\n        ')}

      </div>

    </div>
  </section>
`;
  return layout(ctx, 'listen', { main });
}

// ---------------------------------------------------------------- discography
export function discography(ctx) {
  const r = ctx.recordings, d = r.discography_page, a = ctx.album;
  const main = `${pageHeader(d.eyebrow, d.heading, d.intro, { reveal: true, w: 620 })}
  <section class="section section--first">
    <div class="container">

      <h2 class="eyebrow reveal" style="margin-bottom:1.5rem;">${esc(d.solo_heading)}</h2>

      <div class="disc-featured reveal">
        <div class="disc-featured__cover">
          <img src="${esc(a.cover)}"
               alt="${esc(a.cover_alt)}"
               loading="lazy">
        </div>
        <div class="disc-featured__body">
          <span class="eyebrow">${esc(d.solo_eyebrow)}</span>
          <h2>${esc(a.title)}</h2>
          <p style="color:var(--muted);margin:0 0 0.25rem;">${esc(a.artists)}</p>
          <p style="font-size:0.8rem;letter-spacing:0.16em;text-transform:uppercase;color:var(--silver);margin:0 0 1.5rem;">${esc(a.label)} · ${esc(a.catalogue_number)}</p>
          <p style="font-size:0.9rem;line-height:1.65;color:var(--muted);margin:0 0 2rem;">${esc(a.repertoire_summary)}</p>
          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
            <a class="btn btn--primary" href="${esc(a.listen_url)}" rel="noopener" target="_blank">${esc(a.listen_label)}</a>
            <a class="btn" href="${esc(a.buy_url)}" rel="noopener" target="_blank">${esc(a.buy_label)}</a>
          </div>
        </div>
      </div>

      <hr class="divider" style="margin-bottom:4rem;">

      <h2 class="eyebrow reveal" style="margin-bottom:0.5rem;">${esc(d.orchestral_heading)}</h2>
      <p class="text-muted reveal" style="max-width:620px;margin-bottom:2rem;font-size:0.9rem;">${esc(d.orchestral_intro)}</p>

      <div class="disc-grid stagger">

        ${r.orchestral.map((x) => discCard(x, r.orchestral_credit)).join('\n\n        ')}

      </div>

    </div>
  </section>
`;
  return layout(ctx, 'discography', { main });
}

// ---------------------------------------------------------------- gallery
export function gallery(ctx) {
  const g = ctx.gallery;
  const main = `${pageHeader(g.eyebrow, g.heading, g.intro)}
  <section class="section section--first">
    <div class="container">

      <!-- Polaroid stack. Hover or focus lifts a card; click opens the lightbox. -->
      <div class="polaroid-stack" data-polaroid-stack>
        ${g.images.map((im, i) => `<figure class="polaroid-stack__card" style="--i: ${i};">
          <a href="${esc(im.src)}" data-lightbox-trigger>
            <img src="${esc(im.src)}" alt="${esc(im.alt)}" loading="${i === 0 ? 'eager' : 'lazy'}">
          </a>${im.caption || im.credit ? `\n          <figcaption>${esc([im.caption, im.credit].filter(Boolean).join(' · '))}</figcaption>` : ''}
        </figure>`).join('\n        ')}
      </div>

      <p class="text-muted mt-xl text-center" style="font-size:0.85rem;">
        ${mdi(g.footnote)}
      </p>

    </div>
  </section>
`;
  const afterMain = `
<div class="lightbox" data-lightbox role="dialog" aria-label="Image preview">
  <button class="lightbox__close" data-lightbox-close aria-label="Close">×</button>
  <img alt="">
</div>
`;
  return layout(ctx, 'gallery', { main, afterMain });
}

// ---------------------------------------------------------------- press
export function press(ctx) {
  const p = ctx.press;
  const main = `${pageHeader(p.eyebrow, p.heading, p.intro, { reveal: true })}
  <section class="section section--first">
    <div class="container" style="max-width:860px;">

      ${p.reviews.map((r) => `<article class="press-review reveal" style="border-bottom:1px solid var(--rule);padding-bottom:3rem;margin-bottom:3rem;">
        <header style="margin-bottom:1.5rem;">
          <span class="eyebrow">${esc(r.publication)}</span>
          <p style="font-size:0.85rem;color:var(--muted);margin:0;">${esc([r.reviewer, r.venue, r.date_text].filter(Boolean).join(' · '))}</p>
        </header>

        <blockquote style="font-family:var(--font-display);font-size:1.5rem;line-height:1.4;font-style:italic;color:var(--ink);margin:0 0 1.5rem;border-left:2px solid var(--brass);padding-left:1.5rem;">
          "${esc(r.quote)}"
        </blockquote>

        ${md(r.review).replace(/<p>/g, '<p style="font-size:0.95rem;line-height:1.75rem;color:var(--ink);">')}
      </article>`).join('\n\n      ')}

      <p class="text-muted reveal" style="font-size:0.85rem;font-style:italic;">${mdi(p.footnote)}</p>

    </div>
  </section>
`;
  return layout(ctx, 'press', { main });
}

// ---------------------------------------------------------------- teaching
export function teaching(ctx) {
  const t = ctx.teaching;
  const main = `${pageHeader(t.eyebrow, t.heading, t.intro)}
  <section class="section section--first">
    <div class="container reading">

      <p style="font-size:1.25rem;line-height:1.85rem;">${esc(t.lead)}</p>

      ${md(t.about)}

      <div class="callout">
        <span class="eyebrow">${esc(t.offerings_heading)}</span>
        <ul class="callout__list">
          ${t.offerings.map((o) => `<li>${esc(o.title)} <small>${esc(o.detail)}</small></li>`).join('\n          ')}
        </ul>
      </div>

      ${md(t.how)}

      <div class="text-center mt-xl">
        <a class="btn btn--primary" href="contact.html">${esc(t.cta_label)}</a>
      </div>

    </div>
  </section>
`;
  return layout(ctx, 'teaching', { main });
}

// ---------------------------------------------------------------- contact
export function contact(ctx) {
  const c = ctx.contact, s = ctx.site;
  const main = `${pageHeader(c.eyebrow, c.heading, c.intro)}
  <section class="section section--first">
    <div class="container">
      <div class="contact-grid">

        <aside>
          <dl class="contact-info">
            <dt>${esc(c.direct_label)}</dt>
            <dd><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></dd>

            <dt>${esc(c.bookings_label)}</dt>
            <dd>${esc(c.bookings_text)}</dd>

            <dt>${esc(c.based_in_label)}</dt>
            <dd>${esc(s.location)}</dd>

            <dt>${esc(c.elsewhere_label)}</dt>
            <dd>
              ${c.elsewhere.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join(' ·\n              ')}
            </dd>
          </dl>
${c.note ? `
          <p class="text-muted mt-xl" style="font-size:0.85rem;">${esc(c.note)}</p>
` : ''}        </aside>

        <form class="form" data-form aria-label="Contact form">
          <div class="form-row">
            <div>
              <label for="first-name">First name</label>
              <input id="first-name" name="first-name" type="text" required autocomplete="given-name">
            </div>
            <div>
              <label for="last-name">Last name</label>
              <input id="last-name" name="last-name" type="text" required autocomplete="family-name">
            </div>
          </div>

          <div>
            <label for="email">Email</label>
            <input id="email" name="email" type="email" required autocomplete="email">
          </div>

          <div>
            <label for="subject">Subject</label>
            <select id="subject" name="subject">
              ${c.subjects.map((o) => `<option>${esc(o)}</option>`).join('\n              ')}
            </select>
          </div>

          <div>
            <label for="message">Message</label>
            <textarea id="message" name="message" required></textarea>
          </div>

          <input type="text" name="company" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;" aria-hidden="true">

          <button type="submit" class="btn btn--primary">Send message</button>

          <p data-form-confirm hidden style="color:var(--brass-deep);font-size:0.95rem;margin-top:0.5rem;" tabindex="-1">
            ${esc(c.form_confirmation)}
          </p>
        </form>

      </div>
    </div>
  </section>
`;
  return layout(ctx, 'contact', { main });
}

// ---------------------------------------------------------------- video (detail shell, filled by assets/js/video.js)
export function video(ctx) {
  const v = ctx.videos;
  // Data for video.js. "<" is escaped so no field can close the script tag.
  const data = JSON.stringify(v.videos.map((x) => ({
    id: x.id, title: x.title, channel: x.channel, duration: x.duration, sub: x.subtitle, description: x.description,
  }))).replace(/</g, '\\u003c');
  const main = `
  <section class="video-detail section--first">
    <div class="container">
      <a class="video-detail__back" href="listen.html">&larr; All recordings</a>

      <div class="video-detail__layout">
        <div class="video-detail__embed">
          <div class="video-embed">
            <iframe id="vd-iframe"
                    src=""
                    title=""
                    frameborder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allowfullscreen></iframe>
          </div>
        </div>

        <aside class="video-detail__info">
          <span class="video-detail__channel" id="vd-channel"></span>
          <h1 class="video-detail__title" id="vd-title"></h1>
          <p class="video-detail__sub" id="vd-sub"></p>
          <span class="video-detail__duration" id="vd-duration"></span>
          <div class="video-detail__description" id="vd-description"></div>
        </aside>
      </div>
    </div>
  </section>

  <hr class="divider">

  <section class="section section--carousel">
    <div class="container">
      <div class="section-header" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;max-width:none;margin-bottom:1.75rem;">
        <div>
          <span class="eyebrow">${esc(v.detail_more_eyebrow)}</span>
          <h2 style="margin-bottom:0;">${esc(v.detail_more_heading)}</h2>
        </div>
        ${carouselControls}
      </div>
    </div>

    <div class="vc-track" data-vc-track id="vd-carousel">
      <!-- Populated by video.js -->
    </div>
  </section>

<script>window.MEG_VIDEOS = ${data};</script>
`;
  return layout(ctx, 'video', { main, scripts: ['assets/js/video.js'] });
}
