// One render function per page. Each returns a full HTML string.
// Every text value from content/*.json passes through esc(), md() or mdi(), never raw.
// Section tones: data-tone="paper | pale | sky" sections are whole blocks of colour; with motion on,
// the page ground eases into each tone as its section arrives. "cobalt" is one solid band a page.
import { esc, md, mdi, longDate, label, lines, dotParts, out, realUrl, assetExists, dims } from './helpers.mjs';
import { layout } from './layout.mjs';
import { icon } from './icons.mjs';
import { concertRow, archiveRow, cover, photo, videoCard, railControls, albumCover, upcoming, past } from './parts.mjs';

/** Page opening: the h1 set large, one line, and optionally something beside it. */
const opening = ({ heading, intro, introHtml = '', aside = '', extra = '', name = '', cls = '' }) => `
  <section class="opening${aside ? ' opening--aside' : ''}${cls ? ' ' + cls : ''}" data-tone="paper"${name ? ` aria-label="${esc(name)}"` : ''}>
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
  const recent = past(c.concerts, ctx.today).slice(0, 3);
  const nextRows = c.concerts.map((x) => concertRow(x, ctx.today, 'upcoming')).join('\n        ');
  const recentRows = [...c.concerts].sort((x, y) => y.date.localeCompare(x.date)).map((x) => concertRow(x, ctx.today, 'past')).join('\n        ');

  const main = `
  <section class="hero" data-tone="sky" aria-label="${esc(site.name)}">
    <div class="container hero__grid">
      <figure class="hero__photo" data-hero-photo>
        <img src="${esc(hero.image)}"${dims(hero.image)} alt="${esc(hero.alt)}" fetchpriority="high" decoding="async">
      </figure>
      <div class="hero__text">
        <h1 class="hero__name" data-split="hero">${esc(hero.title)}</h1>
        <div class="hero__aside" data-hero-aside>
          ${hero.subtitle ? `<p class="hero__line">${esc(hero.subtitle)}</p>` : ''}
          <p class="actions">
            <a class="btn" href="contact.html">${esc(h.hero_enquire_label)}</a>
            <a class="link" href="album.html">${esc(h.hero_listen_label)}</a>
          </p>
        </div>
      </div>
    </div>
  </section>

  <section class="band band--cobalt album-band" aria-label="${esc(h.album_label)}">
    <div class="container album-band__grid">
      ${cover(a, { cls: 'album-band__cover' })}
      <div class="album-band__text">
        <h2 data-split>${esc(a.title)}</h2>
        <p class="album-band__artists" data-rise>${esc(a.artists)}</p>
        <p class="album-band__when" data-rise>${esc(h.album_label)}, released ${esc(longDate(a.release_date))}</p>
        <p class="album-band__pitch" data-rise>${esc(a.pitch)}</p>
        <p class="actions" data-rise>
          <a class="btn" href="${esc(a.listen_url)}" target="_blank" rel="noopener">${esc(h.album_listen_label)}</a>
          <a class="link" href="album.html">${esc(label(h.album_link_label))}</a>
        </p>
      </div>
    </div>
  </section>

  <section class="intro" data-tone="paper" aria-label="${esc(label(h.intro_link_label))}">
    <div class="container intro__grid">
      <p class="intro__lede" data-split>${esc(h.intro_lead)}</p>
      ${photo(h.intro_image, h.intro_image_alt, { cls: 'intro__photo' })}
      <div class="intro__more" data-rise>
        <p>${esc(h.intro_continued)}</p>
        <a class="link" href="biography.html">${esc(label(h.intro_link_label))}</a>
      </div>
    </div>
  </section>

  <section class="dates-band" data-tone="sky" aria-label="${esc(h.schedule_label)}">
    <div class="container dates-band__grid">
      <div class="dates-band__head">
        <h2 data-split>${esc(h.schedule_label)}</h2>
        <a class="link" href="schedule.html" data-rise>${esc(label(h.schedule_link_label))}</a>
      </div>
      <div class="dates-band__body">
        <ul class="gigs" id="concert-list-home" data-limit="3">
        ${nextRows}
        </ul>
        <div class="dates-band__empty" data-concert-empty${next.length ? ' hidden' : ''}>
          <p class="statement" data-rise>${esc(h.schedule_empty)}</p>
          ${c.empty_note ? `<p class="dates-band__note" data-rise>${mdi(c.empty_note)}</p>` : ''}
        </div>
        ${recent.length ? `<h3 class="dates-band__recent">${esc(c.archive_heading)}</h3>
        <ul class="gigs gigs--past" data-concert-past data-limit="3">
        ${recentRows}
        </ul>` : ''}
      </div>
    </div>
  </section>

  <section class="listen-band" data-tone="paper" aria-label="${esc(h.listen_label)}">
    <div class="container listen-band__grid">
      <figure class="film" data-loop>
        <video class="film__video" muted loop playsinline preload="none" poster="${esc(h.listen_poster)}" width="1280" height="536" aria-hidden="true" data-autoplay>
          <source src="${esc(h.listen_video)}" type="video/mp4">
        </video>
        <button class="icon-btn icon-btn--on-film" type="button" data-loop-toggle aria-label="Pause the film">${icon.pause(20)}${icon.play(20)}</button>
      </figure>
      <h2 class="listen-band__head" data-split>${esc(h.listen_label)}</h2>
      <div class="listen-band__text" data-rise>
        <p>${esc(h.listen_pitch)}</p>
        <a class="link" href="listen.html">${esc(label(h.listen_button_label))}</a>
      </div>
    </div>
  </section>

  <section class="teach-band" data-tone="pale" aria-label="${esc(t.heading)}">
    <div class="container teach-band__grid">
      <div class="teach-band__head">
        <h2 data-split><a href="teaching.html">${esc(t.heading)}</a></h2>
        <p data-rise>${esc(t.intro)}</p>
      </div>
      <ul class="offers">
        ${t.offerings.map((o) => `<li class="offers__row" data-row><span class="offers__title">${esc(o.title)}</span><span class="offers__detail">${esc(o.detail)}</span></li>`).join('\n        ')}
      </ul>
      <p class="teach-band__act" data-rise><a class="link" href="contact.html">${esc(t.cta_label)}</a></p>
    </div>
  </section>

  <section class="quote" data-tone="paper" aria-label="${esc(h.closing_quote.source)}">
    <div class="container quote__grid">
      <figure class="quote__figure">
        <blockquote class="quote__text"><p data-split>&ldquo;${esc(h.closing_quote.text)}&rdquo;</p></blockquote>
        <figcaption class="quote__by" data-rise>
          <span class="quote__author">${esc(h.closing_quote.author)}</span>
          <span>${esc(h.closing_quote.source)}</span>
          <a class="link" href="press.html">${esc(label(h.quote_link_label))}</a>
        </figcaption>
      </figure>
    </div>
  </section>

  ${contactClose(ctx)}
`;
  return layout(ctx, 'home', { main, bodyClass: 'has-hero' });
}

/** The close of the home page: contact details, the job of the site. */
function contactClose(ctx) {
  const { site, contact: k } = ctx;
  return `<section class="close" data-tone="paper" aria-label="${esc(k.heading)}">
    <div class="container close__grid">
      <h2 data-split>${esc(k.heading)}</h2>
      <dl class="facts close__facts" data-rise>
        <div><dt>${esc(k.direct_label)}</dt><dd><a class="link" href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>
        <div><dt>${esc(k.bookings_label)}</dt><dd>${esc(k.bookings_text)}</dd></div>
        <div><dt>${esc(k.based_in_label)}</dt><dd>${esc(site.location)}</dd></div>
      </dl>
      <p class="actions close__actions" data-rise><a class="btn" href="contact.html">${esc(ctx.home.hero_enquire_label)}</a></p>
    </div>
  </section>`;
}

// ---------------------------------------------------------------- album
export function album(ctx) {
  const a = ctx.album;
  const main = `
  <section class="band band--cobalt record" aria-label="${esc(a.eyebrow)}">
    <div class="container record__grid">
      ${cover(a, { eager: true, cls: 'record__cover', caption: `${esc(a.eyebrow)}. ${esc(a.label)}, ${esc(a.catalogue_number)}` })}
      <div class="record__meta">
        <h1 data-split>${esc(a.title)}</h1>
        <p class="lead" data-rise>${esc(a.artists)}</p>
        <p class="record__label" data-rise>Released ${esc(longDate(a.release_date))}</p>
        <p class="actions" data-rise>
          <a class="btn" href="${esc(a.listen_url)}" target="_blank" rel="noopener">${esc(a.listen_label)}</a>
          <a class="link" href="${esc(a.buy_url)}" target="_blank" rel="noopener">${esc(a.buy_label)}</a>
        </p>
      </div>
    </div>
  </section>

  <section class="tracks-band" data-tone="paper" aria-label="Tracklist">
    <div class="container">
      <ol class="tracks" aria-label="Tracklist">
        ${a.tracklist.map((x, i) => `<li class="tracks__row" data-row><span class="tracks__n num">${i + 1}</span><span class="tracks__title">${esc(x.title)}</span><span class="tracks__composer">${esc(x.composer)}</span></li>`).join('\n        ')}
      </ol>
    </div>
  </section>

  <section class="essay" data-tone="pale" aria-label="${esc(a.about_eyebrow)}">
    <div class="container essay__grid">
      <h2 class="essay__head" data-split>${esc(a.about_heading)}</h2>
      <div class="essay__body prose" data-rise>
        ${md(a.about_text)}
        <p><a class="link" href="listen.html">${esc(label(a.about_link_label))}</a></p>
      </div>
      <div class="essay__side">
        <ul class="platforms" aria-label="Listen on streaming platforms" data-rise>
          ${a.streaming.filter((s) => realUrl(s.url)).map((s) => `<li><a class="link" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)}</a></li>`).join('\n          ')}
        </ul>
        <dl class="facts credits" data-rise>
          ${a.credits.map((x) => `<div><dt>${esc(x.role)}</dt><dd>${esc(x.name)}</dd></div>`).join('\n          ')}
        </dl>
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
  <section class="bio" data-tone="paper" aria-label="${esc(b.eyebrow)}">
    <div class="container bio__grid">
      <div class="bio__text">
        <h1 data-split>${esc(b.heading)}</h1>
        ${b.subheading ? `<p class="bio__sub" data-rise>${esc(b.subheading)}</p>` : ''}
        <div class="bio__first" data-rise>
          ${first}
        </div>
        <p class="actions" data-rise><a class="btn" href="contact.html">${esc(b.cta_label)}</a></p>
      </div>
      <div class="bio__art">
        <figure class="bio__portrait" data-wipe>
          <img src="${esc(b.portrait)}"${dims(b.portrait)} alt="${esc(b.portrait_alt)}" fetchpriority="high" decoding="async">
          ${b.portrait_credit ? `<figcaption class="caption">${esc(b.portrait_credit)}</figcaption>` : ''}
        </figure>
      </div>
    </div>
  </section>
  ${rest.trim() ? `<section class="bio-more" data-tone="paper" aria-label="${esc(b.heading)}, continued">
    <div class="container bio-more__grid">
      <div class="prose" data-rise>
        ${rest}
      </div>
    </div>
  </section>` : ''}
  <section class="bio-facts" data-tone="sky" aria-label="${esc(b.heading)}, in brief">
    <div class="container">
      <dl class="facts facts--wide" data-rise>
        <div><dt>Position</dt><dd>${esc(site.hero.subtitle)}</dd></div>
        <div><dt>${esc(k.based_in_label || 'Based in')}</dt><dd>${esc(site.location)}</dd></div>
        <div><dt>Debut album</dt><dd><a class="link" href="album.html">${esc(a.title)}</a>, ${esc(longDate(a.release_date))}</dd></div>
        <div><dt>${esc(k.direct_label || 'Email')}</dt><dd><a class="link" href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>
      </dl>
    </div>
  </section>
`;
  return layout(ctx, 'biography', { main });
}

// ---------------------------------------------------------------- schedule
export function schedule(ctx) {
  const c = ctx.concerts;
  const next = upcoming(c.concerts, ctx.today);
  const pastAll = [...c.concerts].sort((x, y) => y.date.localeCompare(x.date));
  const aside = c.image ? photo(c.image, c.image_alt || '', { cls: 'opening__photo', eager: true }) : '';
  const main = `${opening({ heading: c.heading, introHtml: mdi(c.intro), aside, name: c.eyebrow, cls: 'opening--schedule' })}

  <section class="dates" data-tone="sky" aria-label="${esc(c.eyebrow)}">
    <div class="container dates__grid">
      <h2 class="visually-hidden">${esc(c.eyebrow)}</h2>
      <ul class="gigs gigs--large" id="concert-list-full"${next.length ? '' : ' hidden'} data-concert-list>
        ${c.concerts.map((x) => concertRow(x, ctx.today, 'upcoming')).join('\n        ')}
      </ul>
      <p class="dates__more" data-concert-more${next.length ? '' : ' hidden'}>${mdi(c.more_dates_message)}</p>

      <div class="booking" data-concert-empty${next.length ? ' hidden' : ''}>
        <p class="statement booking__head" data-split>${esc(c.empty_message)}</p>
        ${c.empty_note ? `<p class="booking__note" data-rise>${mdi(c.empty_note)}</p>` : ''}
        <p class="actions" data-rise><a class="btn" href="contact.html">${esc(c.booking_label)}</a></p>
      </div>
    </div>
  </section>

  <section class="archive" data-tone="paper" aria-label="${esc(c.archive_heading)}">
    <div class="container archive__grid">
      <h2 class="archive__head" data-split>${esc(c.archive_heading)}</h2>
      <ul class="gigs gigs--past" id="concert-list-past" data-concert-past>
        ${pastAll.map((x) => concertRow(x, ctx.today, 'past')).join('\n        ')}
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
    ? `<ul class="inline-links" aria-label="Listen elsewhere" data-rise>${streams.map((s) => `<li><a class="link" href="${esc(s.url)}"${out(s.url)}>${esc(s.label)}</a></li>`).join('')}</ul>`
    : '';
  const main = `${opening({ heading: r.listen.heading, introHtml: mdi(r.listen.intro), extra, name: r.listen.eyebrow, cls: 'opening--listen' })}

  <section class="audio" data-tone="pale" aria-label="${esc(r.audio_eyebrow)}">
    <div class="container audio__grid">
      <div class="audio__head">
        <h2 data-split>${esc(r.audio_heading)}</h2>
        <p data-rise>${esc(r.audio_intro)}</p>
      </div>
      <ol class="tracks tracks--audio">
        ${r.audio.map((x, i) => {
          const can = assetExists(x.file);
          return `<li class="tracks__row" data-row${can ? ' data-audio' : ''}>
          ${can ? `<button class="icon-btn" type="button" data-audio-play aria-label="Play ${esc(x.title)}">${icon.play(20)}${icon.pause(20)}</button>` : `<span class="tracks__n num">${i + 1}</span>`}
          <span class="tracks__title">${esc(x.title)}</span>
          <span class="tracks__composer">${esc(x.detail)}</span>
          ${can ? `<audio preload="none" src="${esc(x.file)}"></audio>` : ''}
        </li>`;
        }).join('\n        ')}
      </ol>
      ${r.audio_footnote && playable.length < r.audio.length ? `<p class="audio__note caption">${esc(r.audio_footnote)}</p>` : ''}
    </div>
  </section>

  <section class="films" data-tone="paper" aria-label="${esc(v.eyebrow)}">
    <div class="container films__head">
      <h2 data-split>${esc(v.heading)}</h2>
      ${railControls('films', 'films')}
    </div>
    <ul class="rail" id="films" tabindex="0" aria-label="${esc(v.heading)}" data-rail data-lenis-prevent-horizontal>
        ${v.videos.map(videoCard).join('\n        ')}
    </ul>
  </section>

  <section class="sleeves" data-tone="sky" aria-label="${esc(r.orchestral_eyebrow)}">
    <div class="container sleeves__head">
      <div>
        <h2 data-split>${esc(r.orchestral_heading)}</h2>
        <p class="sleeves__intro" data-rise>${esc(r.orchestral_intro)}</p>
      </div>
      ${railControls('sleeves', 'albums')}
    </div>
    <ul class="rail rail--sleeves" id="sleeves" tabindex="0" aria-label="${esc(r.orchestral_heading)}" data-rail data-lenis-prevent-horizontal>
        ${r.orchestral.map((x) => albumCover(x, r.orchestral_credit)).join('\n        ')}
    </ul>
    <div class="container"><p class="sleeves__more"><a class="link" href="discography.html">${esc(r.discography_link_label)}</a></p></div>
  </section>
`;
  return layout(ctx, 'listen', { main, scripts: playable.length ? ['assets/js/audio.js?v=30'] : [] });
}

// ---------------------------------------------------------------- discography
export function discography(ctx) {
  const r = ctx.recordings, d = r.discography_page, a = ctx.album;
  const main = `${opening({ heading: d.heading, intro: d.intro, name: d.eyebrow, cls: 'opening--wide' })}

  <section class="band band--cobalt solo" aria-label="${esc(d.solo_heading)}">
    <div class="container solo__grid">
      ${cover(a, { cls: 'solo__cover', caption: esc(d.solo_heading) })}
      <div class="solo__text">
        <h2 data-split>${esc(a.title)}</h2>
        <p class="lead" data-rise>${esc(a.artists)}</p>
        <ul class="plain-list" data-rise>
          ${dotParts(a.repertoire_summary).map((x) => `<li>${esc(x)}</li>`).join('\n          ')}
        </ul>
        <p class="caption" data-rise>${lines(d.solo_eyebrow)}</p>
        <p class="actions" data-rise>
          <a class="btn" href="${esc(a.listen_url)}" rel="noopener" target="_blank">${esc(a.listen_label)}</a>
          <a class="link" href="${esc(a.buy_url)}" rel="noopener" target="_blank">${esc(a.buy_label)}</a>
        </p>
      </div>
    </div>
  </section>

  <section class="catalogue" data-tone="paper" aria-label="${esc(d.orchestral_heading)}">
    <div class="container">
      <div class="catalogue__head">
        <h2 data-split>${esc(d.orchestral_heading)}</h2>
        <p data-rise>${esc(d.orchestral_intro)}</p>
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
  const main = `${opening({ heading: g.heading, intro: g.intro, name: g.eyebrow, cls: 'opening--gallery' })}

  <section class="hang" data-tone="paper" aria-label="${esc(g.heading)}">
    <div class="container">
      <ul class="hang__wall">
        ${g.images.map((im, i) => {
          const cap = [im.caption, im.credit].filter(Boolean).map(esc).join('<br>');
          return `<li class="hang__item" data-row>
          <figure>
            <a class="hang__link" href="${esc(im.src)}" data-lightbox-trigger aria-label="Open larger: ${esc(im.alt)}">
              <img src="${esc(im.src)}"${dims(im.src)} alt="${esc(im.alt)}" ${i < 4 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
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
  const main = `${opening({ heading: p.heading, intro: p.intro, name: p.eyebrow, cls: 'opening--wide', extra: p.footnote ? `<p class="opening__note" data-rise>${mdi(p.footnote)}</p>` : '' })}

  ${p.reviews.map((r) => `<article class="review" aria-label="${esc(r.publication)}">
    <section class="review__band" data-tone="sky" aria-label="${esc(r.publication)}, quoted">
      <div class="container">
        <blockquote class="review__quote"><p data-split>&ldquo;${esc(r.quote)}&rdquo;</p></blockquote>
      </div>
    </section>
    <div class="container review__grid">
      <p class="review__by" data-rise>
        <span class="review__pub">${esc(r.publication)}</span>
        ${[r.reviewer, r.venue, r.date_text].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('\n        ')}
      </p>
      <div class="review__body prose" data-rise>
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
  const aside = t.image ? photo(t.image, t.image_alt || '', { cls: 'opening__photo opening__photo--square', eager: true }) : '';
  const main = `${opening({ heading: t.heading, intro: t.intro, aside, name: t.eyebrow, cls: 'opening--teaching' })}

  <section class="letter" data-tone="pale" aria-label="${esc(t.heading)}">
    <div class="container letter__grid">
      <p class="letter__lead" data-split>${esc(t.lead)}</p>
      <div class="prose letter__body" data-rise>
        ${md(t.about)}
      </div>
    </div>
  </section>

  <section class="offer" data-tone="paper" aria-label="${esc(t.offerings_heading)}">
    <div class="container offer__grid">
      <h2 class="offer__head" data-split>${esc(t.offerings_heading)}</h2>
      <ul class="offers offers--large">
        ${t.offerings.map((o) => `<li class="offers__row" data-row><h3 class="offers__title">${esc(o.title)}</h3><p class="offers__detail">${esc(o.detail)}</p></li>`).join('\n        ')}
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
  <section class="enquiry" data-tone="paper" aria-label="${esc(c.eyebrow)}">
    <div class="container enquiry__grid">
      <div class="enquiry__text">
        <h1 data-split>${esc(c.heading)}</h1>
        <p class="lead" data-rise>${esc(c.intro)}</p>
        <dl class="facts" data-rise>
          <div><dt>${esc(c.direct_label)}</dt><dd><a class="link" href="mailto:${esc(s.email)}">${esc(s.email)}</a></dd></div>
          <div><dt>${esc(c.bookings_label)}</dt><dd>${esc(c.bookings_text)}</dd></div>
          <div><dt>${esc(c.based_in_label)}</dt><dd>${esc(s.location)}</dd></div>
          ${c.elsewhere?.length ? `<div><dt>${esc(c.elsewhere_label)}</dt><dd><ul class="inline-links">${c.elsewhere.map((l) => `<li><a class="link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('')}</ul></dd></div>` : ''}
        </dl>
        ${c.note ? `<p class="caption">${esc(c.note)}</p>` : ''}
      </div>

      <form class="letter-form" data-form data-endpoint="${esc(c.form_endpoint || '')}" data-mailto="${esc(s.email)}" novalidate aria-label="Contact form">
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
          <textarea id="message" name="message" rows="6" required></textarea>
        </div>
        <input class="honeypot" type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="letter-form__send">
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
  <section class="watch" data-tone="paper" aria-label="${esc(v.eyebrow)}">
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

  <section class="films" data-tone="pale" aria-label="${esc(v.detail_more_eyebrow)}">
    <div class="container films__head">
      <h2 data-split>${esc(v.detail_more_heading)}</h2>
      ${railControls('vd-carousel', 'films')}
    </div>
    <ul class="rail" id="vd-carousel" tabindex="0" aria-label="${esc(v.detail_more_heading)}" data-rail data-lenis-prevent-horizontal>
        ${v.videos.slice(1).map(videoCard).join('\n        ')}
    </ul>
  </section>

<script>window.MEG_VIDEOS = ${data};</script>
`;
  return layout(ctx, 'video', { main, scripts: ['assets/js/video.js?v=30'] });
}
