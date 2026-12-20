// One render function per page. Each returns a full HTML string.
// Every text value from content/*.json passes through esc(), md() or mdi(), never raw.
import { esc, md, mdi, longDate, label, lines, dotParts, out, realUrl, assetExists, dims } from './helpers.mjs';
import { layout } from './layout.mjs';
import { icon } from './icons.mjs';
import { concertRow, archiveRow, coverPrint, photo, videoCard, railControls, albumCover, upcoming, past } from './parts.mjs';

/** Page opening: the h1, one line, and optionally a photograph beside them. */
const opening = ({ heading, intro, introHtml = '', aside = '', extra = '', name = '' }) => `
  <section class="opening${aside ? ' opening--split' : ''}"${name ? ` aria-label="${esc(name)}"` : ''}>
    <div class="container opening__grid">
      <div class="opening__text">
        <h1 data-split>${esc(heading)}</h1>
        ${intro || introHtml ? `<p class="lead" data-rise>${introHtml || esc(intro)}</p>` : ''}
        ${extra}
      </div>
      ${aside ? `<div class="opening__aside">${aside}</div>` : ''}
    </div>
  </section>`;

// ---------------------------------------------------------------- home
export function home(ctx) {
  const { site, home: h, album: a, concerts: c, teaching: t } = ctx;
  const hero = site.hero;
  const next = upcoming(c.concerts, ctx.today);
  const nextRows = c.concerts.map((x) => concertRow(x, ctx.today, 'upcoming')).join('\n        ');
  const recent = past(c.concerts, ctx.today);
  const recentRows = [...c.concerts].sort((x, y) => y.date.localeCompare(x.date)).map((x) => concertRow(x, ctx.today, 'past')).join('\n        ');

  const main = `
  <section class="hero" aria-label="${esc(site.name)}">
    <figure class="hero__photo" data-hero-photo>
      <img src="${esc(hero.image)}"${dims(hero.image)} alt="${esc(hero.alt)}" fetchpriority="high" decoding="async">
    </figure>
    <div class="container hero__inner">
      <div class="hero__text">
        <h1 class="hero__name" data-split="hero">${esc(hero.title)}</h1>
        <div class="hero__aside" data-hero-aside>
          ${hero.subtitle ? `<p class="lead hero__line">${esc(hero.subtitle)}</p>` : ''}
          <p class="actions">
            <a class="btn" href="contact.html">${esc(h.hero_enquire_label)}</a>
            <a class="link" href="album.html">${esc(h.hero_listen_label)}</a>
          </p>
        </div>
      </div>
    </div>
  </section>

  ${block({ id: 'home-album', heading: a.title, body: `
        <div class="block__a" data-rise>
          ${coverPrint(a, { caption: `${esc(h.album_label)}, released ${esc(longDate(a.release_date))}` })}
        </div>
        <div class="block__b stack" data-rise>
          <p class="block__lede">${esc(a.artists)}</p>
          <p class="lead">${esc(a.pitch)}</p>
          <p class="actions">
            <a class="btn" href="${esc(a.listen_url)}" target="_blank" rel="noopener">${esc(h.album_listen_label)}</a>
            <a class="link" href="album.html">${esc(label(h.album_link_label))}</a>
          </p>
        </div>` })}

  ${block({ id: 'home-biography', heading: ctx.biography.eyebrow, well: true, body: `
        <div class="block__a stack" data-rise>
          <p class="block__lede">${esc(h.intro_lead)}</p>
          <p>${esc(h.intro_continued)}</p>
          <p class="actions"><a class="link" href="biography.html">${esc(label(h.intro_link_label))}</a></p>
        </div>
        <div class="block__b block__b--media" data-rise>
          ${photo(h.intro_image, h.intro_image_alt, { cls: 'photo--wide' })}
        </div>` })}

  ${block({ id: 'home-listen', heading: h.listen_label, body: `
        <div class="block__full" data-rise>
          <figure class="film" data-loop>
            <video class="film__video" muted loop playsinline preload="none" poster="${esc(h.listen_poster)}" width="1280" height="536" aria-hidden="true" data-autoplay>
              <source src="${esc(h.listen_video)}" type="video/mp4">
            </video>
            <button class="icon-btn icon-btn--on-film" type="button" data-loop-toggle aria-label="Pause the film">${icon.pause(20)}${icon.play(20)}</button>
          </figure>
        </div>
        <div class="block__a stack" data-rise>
          <p class="lead">${esc(h.listen_pitch)}</p>
          <p class="actions"><a class="btn" href="listen.html">${esc(label(h.listen_button_label))}</a></p>
        </div>` })}

  ${block({ id: 'home-schedule', heading: h.schedule_label, well: true, scope: 'data-concert-scope', body: `
        <div class="block__a stack" data-rise>
          <div class="stack" data-concert-empty${next.length ? ' hidden' : ''}>
            <p class="block__lede">${esc(h.schedule_empty)}</p>
            ${c.empty_note ? `<p>${mdi(c.empty_note)}</p>` : ''}
          </div>
          <p class="actions"><a class="link" href="schedule.html">${esc(label(h.schedule_link_label))}</a></p>
        </div>
        <div class="block__b">
          <ul class="gigs gigs--compact" id="concert-list-home" data-limit="3"${next.length ? '' : ' hidden'}>
          ${nextRows}
          </ul>
          ${recent.length ? `<div class="block__sub" data-concert-empty${next.length ? ' hidden' : ''}>
            <h3>${esc(c.archive_heading)}</h3>
            <ul class="gigs gigs--compact gigs--past" data-concert-past data-limit="3">
            ${recentRows}
            </ul>
          </div>` : ''}
        </div>` })}

  ${block({ id: 'home-teaching', heading: t.eyebrow, body: `
        <div class="block__a stack" data-rise>
          <p class="lead">${esc(t.intro)}</p>
          <p class="actions"><a class="link" href="teaching.html">${esc(t.heading)}</a></p>
        </div>
        <ul class="block__b rows">
          ${t.offerings.map((o) => `<li data-row><h3>${esc(o.title)}</h3><p>${esc(o.detail)}</p></li>`).join('\n          ')}
        </ul>` })}

  ${contactClose(ctx)}
`;
  return layout(ctx, 'home', { main, bodyClass: 'has-hero' });
}

/**
 * One home section: an ink rule across the container, the section's name as its heading,
 * then the content on the 12-column grid. Every section below the hero uses it, so each one
 * reads as its own block. "well" sets it on the paper-2 tone, and the tones alternate.
 */
function block({ id, heading, body, well = false, scope = '' }) {
  return `<section class="block${well ? ' block--well' : ''}" aria-labelledby="${id}"${scope ? ` ${scope}` : ''}>
    <div class="container">
      <div class="block__head"><h2 id="${id}" data-split>${esc(heading)}</h2></div>
      <div class="block__body">
        ${body}
      </div>
    </div>
  </section>`;
}

/** The close of the home page: contact details, the job of the site. */
function contactClose(ctx) {
  const { site, contact: k } = ctx;
  return block({ id: 'home-contact', heading: k.eyebrow, well: true, body: `
        <div class="block__a stack" data-rise>
          <p class="block__lede"><a class="block__email" href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
          <p class="actions"><a class="btn" href="contact.html">${esc(ctx.home.hero_enquire_label)}</a></p>
        </div>
        <dl class="facts block__b" data-rise>
          <div><dt>${esc(k.bookings_label)}</dt><dd>${esc(k.bookings_text)}</dd></div>
          <div><dt>${esc(k.based_in_label)}</dt><dd>${esc(site.location)}</dd></div>
        </dl>` });
}

// ---------------------------------------------------------------- album
export function album(ctx) {
  const a = ctx.album;
  const main = `
  <section class="record" aria-label="${esc(a.eyebrow)}">
    <div class="container record__grid">
      <div class="record__art">
        ${coverPrint(a, { eager: true, caption: esc(a.eyebrow) })}
      </div>
      <div class="record__meta">
        <h1 data-split>${esc(a.title)}</h1>
        <p class="lead record__lead" data-rise>${esc(a.artists)}<span class="record__label">${esc(a.label)}, released ${esc(longDate(a.release_date))}</span></p>
        <p class="actions">
          <a class="btn" href="${esc(a.listen_url)}" target="_blank" rel="noopener">${esc(a.listen_label)}</a>
          <a class="link" href="${esc(a.buy_url)}" target="_blank" rel="noopener">${esc(a.buy_label)}</a>
        </p>

        <ol class="tracks ruled" aria-label="Tracklist">
          ${a.tracklist.map((x, i) => `<li data-row><span class="tracks__n num">${i + 1}</span><span class="tracks__title">${esc(x.title)}</span><span class="tracks__composer">${esc(x.composer)}</span></li>`).join('\n          ')}
        </ol>
      </div>
    </div>
  </section>

  <section class="essay" aria-label="${esc(a.about_eyebrow)}">
    <div class="container essay__grid">
      <h2 data-split>${esc(a.about_heading)}</h2>
      <div class="record__more">
          <ul class="platforms" aria-label="Listen on streaming platforms">
            ${a.streaming.filter((s) => realUrl(s.url)).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)}</a></li>`).join('\n            ')}
          </ul>
          <dl class="facts credits">
            ${a.credits.map((x) => `<div><dt>${esc(x.role)}</dt><dd>${esc(x.name)}</dd></div>`).join('\n            ')}
          </dl>
        </div>

      <div class="essay__body prose dropcap" data-rise>
        ${md(a.about_text)}
        <p><a class="link" href="listen.html">${esc(label(a.about_link_label))}</a></p>
      </div>
    </div>
  </section>
`;
  return layout(ctx, 'album', { main });
}

// ---------------------------------------------------------------- biography
export function biography(ctx) {
  const b = ctx.biography;
  const site = ctx.site;
  const k = ctx.contact;
  const a = ctx.album;
  const html = md(b.body);
  const cut = html.indexOf('</p>') + 4;
  const first = html.slice(0, cut);
  const rest = html.slice(cut);
  const main = `
  <section class="bio" aria-label="${esc(b.eyebrow)}">
    <div class="container bio__grid">
      <div class="bio__art">
        <figure class="print print--portrait">
          <div class="print__mat stock">
            <img src="${esc(b.portrait)}"${dims(b.portrait)} alt="${esc(b.portrait_alt)}" fetchpriority="high" decoding="async">
          </div>
          ${b.portrait_credit ? `<figcaption class="caption">${esc(b.portrait_credit)}</figcaption>` : ''}
        </figure>
      </div>
      <div class="bio__text">
        <h1 data-split>${esc(b.heading)}</h1>
        ${b.subheading ? `<p class="lead" data-rise>${esc(b.subheading)}</p>` : ''}
        <p class="actions" data-rise><a class="btn" href="contact.html">${esc(b.cta_label)}</a></p>
        <div class="prose dropcap bio__first" data-rise>
          ${first}
        </div>
      </div>
    </div>
  </section>
  ${rest.trim() ? `<section class="bio-more" aria-label="${esc(b.heading)}, continued">
    <div class="container bio-more__grid">
      <dl class="facts bio-more__facts">
        <div><dt>Position</dt><dd>${esc(site.hero.subtitle)}</dd></div>
        <div><dt>${esc(k.based_in_label || 'Based in')}</dt><dd>${esc(site.location)}</dd></div>
        <div><dt>Debut album</dt><dd><a href="album.html">${esc(a.title)}</a>, ${esc(longDate(a.release_date))}</dd></div>
        <div><dt>${esc(k.direct_label || 'Email')}</dt><dd><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>
      </dl>
      <div class="prose bio-more__body" data-rise>
        ${rest}
      </div>
    </div>
  </section>` : ''}
`;
  return layout(ctx, 'biography', { main });
}

// ---------------------------------------------------------------- schedule
export function schedule(ctx) {
  const c = ctx.concerts;
  const next = upcoming(c.concerts, ctx.today);
  const past = [...c.concerts].sort((x, y) => y.date.localeCompare(x.date));
  const aside = c.image ? photo(c.image, c.image_alt || '', { cls: 'photo--wide', eager: true }) : '';
  const main = `${opening({ heading: c.heading, introHtml: mdi(c.intro), aside, name: c.eyebrow })}

  <section class="dates" aria-label="${esc(c.eyebrow)}">
    <div class="container">
      <h2 class="visually-hidden">${esc(c.eyebrow)}</h2>
      <ul class="gigs gigs--large ruled" id="concert-list-full"${next.length ? '' : ' hidden'} data-concert-list>
        ${c.concerts.map((x) => concertRow(x, ctx.today, 'upcoming')).join('\n        ')}
      </ul>
      <p class="dates__more" data-concert-more${next.length ? '' : ' hidden'}>${mdi(c.more_dates_message)}</p>

      <div class="booking stock" data-concert-empty${next.length ? ' hidden' : ''}>
        <p class="booking__head" data-split>${esc(c.empty_message)}</p>
        ${c.empty_note ? `<p class="booking__note">${mdi(c.empty_note)}</p>` : ''}
        <p class="actions"><a class="btn" href="contact.html">${esc(c.booking_label)}</a></p>
      </div>
    </div>
  </section>

  <section class="archive" aria-label="${esc(c.archive_heading)}">
    <div class="container archive__grid">
      <h2 data-split>${esc(c.archive_heading)}</h2>
      <ul class="gigs ruled" id="concert-list-past" data-concert-past>
        ${past.map((x) => concertRow(x, ctx.today, 'past')).join('\n        ')}
        ${c.archive.map(archiveRow).join('\n        ')}
      </ul>
    </div>
  </section>
`;
  return layout(ctx, 'schedule', { main });
}

// ---------------------------------------------------------------- listen
export function listen(ctx) {
  const r = ctx.recordings, v = ctx.videos;
  const streams = r.streaming_links.filter((s) => realUrl(s.url));
  const playable = r.audio.filter((x) => assetExists(x.file));
  const extra = streams.length
    ? `<ul class="inline-links" aria-label="Listen elsewhere">${streams.map((s) => `<li><a href="${esc(s.url)}"${out(s.url)}>${esc(s.label)}</a></li>`).join('')}</ul>`
    : '';
  const main = `${opening({ heading: r.listen.heading, introHtml: mdi(r.listen.intro), extra, name: r.listen.eyebrow })}

  <section class="audio" aria-label="${esc(r.audio_eyebrow)}">
    <div class="container audio__grid">
      <div class="audio__head">
        <h2 data-split>${esc(r.audio_heading)}</h2>
        <p>${esc(r.audio_intro)}</p>
      </div>
      <ol class="tracks tracks--audio ruled">
        ${r.audio.map((x, i) => {
          const can = assetExists(x.file);
          return `<li data-row${can ? ' data-audio' : ''}>
          ${can ? `<button class="icon-btn" type="button" data-audio-play aria-label="Play ${esc(x.title)}">${icon.play(20)}${icon.pause(20)}</button>` : `<span class="tracks__n">${i + 1}</span>`}
          <span class="tracks__title">${esc(x.title)}</span>
          <span class="tracks__composer">${esc(x.detail)}</span>
          ${can ? `<audio preload="none" src="${esc(x.file)}"></audio>` : ''}
        </li>`;
        }).join('\n        ')}
      </ol>
      ${r.audio_footnote && playable.length < r.audio.length ? `<p class="audio__note caption">${esc(r.audio_footnote)}</p>` : ''}
    </div>
  </section>

  <section class="films" aria-label="${esc(v.eyebrow)}">
    <div class="container films__head">
      <h2 data-split>${esc(v.heading)}</h2>
      ${railControls('films', 'films')}
    </div>
    <ul class="rail" id="films" tabindex="0" aria-label="${esc(v.heading)}" data-rail>
        ${v.videos.map(videoCard).join('\n        ')}
    </ul>
  </section>

  <section class="sleeves" aria-label="${esc(r.orchestral_eyebrow)}">
    <div class="container sleeves__head">
      <div>
        <h2 data-split>${esc(r.orchestral_heading)}</h2>
        <p class="sleeves__intro">${esc(r.orchestral_intro)}</p>
      </div>
      ${railControls('sleeves', 'albums')}
    </div>
    <ul class="rail rail--sleeves" id="sleeves" tabindex="0" aria-label="${esc(r.orchestral_heading)}" data-rail>
        ${r.orchestral.map((x) => albumCover(x, r.orchestral_credit)).join('\n        ')}
    </ul>
    <div class="container"><p class="sleeves__more"><a class="link" href="discography.html">${esc(r.discography_link_label)}</a></p></div>
  </section>
`;
  return layout(ctx, 'listen', { main, scripts: playable.length ? ['assets/js/audio.js?v=21'] : [] });
}

// ---------------------------------------------------------------- discography
export function discography(ctx) {
  const r = ctx.recordings, d = r.discography_page, a = ctx.album;
  const main = `${opening({ heading: d.heading, intro: d.intro, name: d.eyebrow })}

  <section class="solo" aria-label="${esc(d.solo_heading)}">
    <div class="container solo__grid">
      ${coverPrint(a, { caption: esc(d.solo_heading) })}
      <div class="solo__text">
        <h2 data-split>${esc(a.title)}</h2>
        <p class="lead">${esc(a.artists)}</p>
        <ul class="plain-list">
          ${dotParts(a.repertoire_summary).map((x) => `<li>${esc(x)}</li>`).join('\n          ')}
        </ul>
        <p class="caption">${lines(d.solo_eyebrow)}</p>
        <p class="actions">
          <a class="btn" href="${esc(a.listen_url)}" rel="noopener" target="_blank">${esc(a.listen_label)}</a>
          <a class="link" href="${esc(a.buy_url)}" rel="noopener" target="_blank">${esc(a.buy_label)}</a>
        </p>
      </div>
    </div>
  </section>

  <section class="catalogue" aria-label="${esc(d.orchestral_heading)}">
    <div class="container">
      <div class="catalogue__head">
        <h2 data-split>${esc(d.orchestral_heading)}</h2>
        <p>${esc(d.orchestral_intro)}</p>
      </div>
      <ol class="index">
        ${r.orchestral.map((x) => `<li data-row>
          <a class="index__row" href="${esc(x.url)}" target="_blank" rel="noopener">
            <img src="${esc(x.cover)}" width="300" height="300" alt="" loading="lazy" decoding="async">
            <span class="index__title">${esc(x.title)}</span>
            <span class="index__sub">${esc(r.orchestral_credit)}</span>
          </a>
        </li>`).join('\n        ')}
      </ol>
    </div>
  </section>
`;
  return layout(ctx, 'discography', { main });
}

// ---------------------------------------------------------------- gallery
export function gallery(ctx) {
  const g = ctx.gallery;
  const main = `${opening({ heading: g.heading, intro: g.intro, name: g.eyebrow })}

  <section class="hang" aria-label="${esc(g.heading)}">
    <div class="container">
      <ul class="hang__wall">
        ${g.images.map((im, i) => {
          const cap = [im.caption, im.credit].filter(Boolean).map(esc).join('<br>');
          return `<li class="hang__item" data-row>
          <figure>
            <a class="hang__link" href="${esc(im.src)}" data-lightbox-trigger aria-label="Open larger: ${esc(im.alt)}">
              <img src="${esc(im.src)}"${dims(im.src)} alt="${esc(im.alt)}" ${i < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
            </a>
            ${cap ? `<figcaption class="caption">${cap}</figcaption>` : ''}
          </figure>
        </li>`;
        }).join('\n        ')}
      </ul>
      ${g.footnote ? `<p class="hang__note">${mdi(g.footnote)}</p>` : ''}
    </div>
  </section>
`;
  const afterMain = `
<dialog class="lightbox" data-lightbox aria-label="Photograph">
  <button class="icon-btn lightbox__close" type="button" data-lightbox-close aria-label="Close">${icon.x(24)}</button>
  <img data-lightbox-img src="${esc(g.images[0]?.src || '')}"${dims(g.images[0]?.src)} alt="">
</dialog>
`;
  return layout(ctx, 'gallery', { main, afterMain });
}

// ---------------------------------------------------------------- press
export function press(ctx) {
  const p = ctx.press;
  const main = `${opening({ heading: p.heading, introHtml: `${esc(p.intro)}${p.footnote ? ` <span class="opening__note">${mdi(p.footnote)}</span>` : ''}`, name: p.eyebrow })}

  ${p.reviews.map((r) => `<article class="review">
    <div class="container review__grid">
      <blockquote class="review__quote"><p data-split>&ldquo;${esc(r.quote)}&rdquo;</p></blockquote>
      <p class="review__by" data-rise>
        <span class="review__pub">${esc(r.publication)}</span>
        ${[r.reviewer, r.venue, r.date_text].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('\n        ')}
      </p>
      <div class="review__body prose dropcap" data-rise>
        ${md(r.review)}
      </div>
    </div>
  </article>`).join('\n\n  ')}

`;
  return layout(ctx, 'press', { main });
}

// ---------------------------------------------------------------- teaching
export function teaching(ctx) {
  const t = ctx.teaching;
  const aside = t.image ? photo(t.image, t.image_alt || '', { cls: 'photo--wide', eager: true }) : '';
  const main = `${opening({ heading: t.heading, intro: t.intro, aside, name: t.eyebrow })}

  <section class="letter" aria-label="${esc(t.heading)}">
    <div class="container letter__grid">
      <p class="letter__lead" data-split>${esc(t.lead)}</p>
      <div class="prose letter__body" data-rise>
        ${md(t.about)}
      </div>
    </div>
  </section>

  <section class="offer" aria-label="${esc(t.offerings_heading)}">
    <div class="container offer__grid">
      <h2 data-split>${esc(t.offerings_heading)}</h2>
      <ul class="offer__rows ruled">
        ${t.offerings.map((o) => `<li data-row><h3>${esc(o.title)}</h3><p>${esc(o.detail)}</p></li>`).join('\n        ')}
      </ul>
      <div class="prose offer__how" data-rise>
        ${md(t.how)}
        <p class="actions"><a class="btn" href="contact.html">${esc(t.cta_label)}</a></p>
      </div>
    </div>
  </section>
`;
  return layout(ctx, 'teaching', { main });
}

// ---------------------------------------------------------------- contact
export function contact(ctx) {
  const c = ctx.contact, s = ctx.site;
  const main = `
  <section class="enquiry" aria-label="${esc(c.eyebrow)}">
    <div class="container enquiry__grid">
      <div class="enquiry__text">
        <h1 data-split>${esc(c.heading)}</h1>
        <p class="lead">${esc(c.intro)}</p>
        <dl class="facts">
          <div><dt>${esc(c.direct_label)}</dt><dd><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></dd></div>
          <div><dt>${esc(c.bookings_label)}</dt><dd>${esc(c.bookings_text)}</dd></div>
          <div><dt>${esc(c.based_in_label)}</dt><dd>${esc(s.location)}</dd></div>
          ${c.elsewhere?.length ? `<div><dt>${esc(c.elsewhere_label)}</dt><dd><ul class="inline-links">${c.elsewhere.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('')}</ul></dd></div>` : ''}
        </dl>
        ${c.note ? `<p class="caption">${esc(c.note)}</p>` : ''}
      </div>

      <form class="letterpress stock" data-rise data-form data-endpoint="${esc(c.form_endpoint || '')}" data-mailto="${esc(s.email)}" novalidate aria-label="Contact form">
        <p class="letterpress__house">${esc(s.name)}</p>
        <div class="field-row">
          <div class="field">
            <label for="first-name">First name</label>
            <input id="first-name" name="first-name" type="text" required autocomplete="given-name">
          </div>
          <div class="field">
            <label for="last-name">Last name</label>
            <input id="last-name" name="last-name" type="text" required autocomplete="family-name">
          </div>
        </div>
        <div class="field">
          <label for="email">Email</label>
          <input id="email" name="email" type="email" required autocomplete="email" inputmode="email">
        </div>
        <fieldset class="field choice">
          <legend>Subject</legend>
          <div class="choice__set">
            ${c.subjects.map((o, i) => `<span class="choice__item"><input type="radio" name="subject" id="subject-${i}" value="${esc(o)}"${i === 0 ? ' checked' : ''}><label for="subject-${i}">${esc(o)}</label></span>`).join('\n            ')}
          </div>
        </fieldset>
        <div class="field">
          <label for="message">Message</label>
          <textarea id="message" name="message" rows="5" required></textarea>
        </div>
        <input class="honeypot" type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="letterpress__send">
          <button type="submit" class="btn">Send message</button>
          <p class="form-help" id="form-help" data-form-help aria-live="polite"></p>
        </div>
        <p class="form-thanks" data-form-confirm hidden tabindex="-1">${esc(c.form_confirmation)}</p>
      </form>
    </div>
  </section>
`;
  return layout(ctx, 'contact', { main });
}

// ---------------------------------------------------------------- video (detail page; video.js swaps in the ?id= video)
export function video(ctx) {
  const v = ctx.videos;
  // Data for video.js. "<" is escaped so no field can close the script tag.
  const data = JSON.stringify(v.videos.map((x) => ({
    id: x.id, title: x.title, channel: x.channel, duration: x.duration, sub: x.subtitle, description: x.description,
    card_title: x.card_title, card_sub: x.card_subtitle,
  }))).replace(/</g, '\\u003c');
  const first = v.videos[0];
  const main = `
  <section class="watch" aria-label="${esc(v.eyebrow)}">
    <div class="container">
      <p class="watch__back"><a class="link" href="listen.html">All recordings</a></p>
      <div class="watch__grid">
        <div class="watch__screen">
          <a class="watch__poster" id="vd-play" data-watch-play href="https://www.youtube.com/watch?v=${esc(first.id)}" target="_blank" rel="noopener">
            <img id="vd-thumb" src="https://img.youtube.com/vi/${esc(first.id)}/hqdefault.jpg" width="480" height="360" alt="" decoding="async">
            <span class="watch__play">${icon.play(28)}</span>
            <span class="visually-hidden" id="vd-play-label">Play ${esc(first.title)}</span>
          </a>
        </div>
        <div class="watch__info">
          <h1 class="watch__title" id="vd-title">${esc(first.title)}</h1>
          <p class="watch__sub" id="vd-sub">${esc(first.subtitle)}</p>
          <dl class="facts facts--tight">
            <div><dt>Channel</dt><dd id="vd-channel">${esc(first.channel)}</dd></div>
            <div><dt>Length</dt><dd id="vd-duration">${esc(first.duration)}</dd></div>
          </dl>
          <div class="watch__description" id="vd-description">${first.description.split(/\n\s*\n/).map((b) => `<p>${b.split('\n').map((l) => esc(l.trim())).join('<br>')}</p>`).join('')}</div>
        </div>
      </div>
    </div>
  </section>

  <section class="films" aria-label="${esc(v.detail_more_eyebrow)}">
    <div class="container films__head">
      <h2 data-split>${esc(v.detail_more_heading)}</h2>
      ${railControls('vd-carousel', 'films')}
    </div>
    <ul class="rail" id="vd-carousel" tabindex="0" aria-label="${esc(v.detail_more_heading)}" data-rail>
        ${v.videos.slice(1).map(videoCard).join('\n        ')}
    </ul>
  </section>

<script>window.MEG_VIDEOS = ${data};</script>
`;
  return layout(ctx, 'video', { main, scripts: ['assets/js/video.js?v=21'] });
}
