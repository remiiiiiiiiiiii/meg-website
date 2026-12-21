// One render function per page. Each returns a full HTML string.
// Every text value from content/*.json passes through esc(), md() or mdi(), never raw.
import { esc, md, mdi, longDate, label, lines, dotParts, out, realUrl, ifReal, assetExists, dims, parts, srcset, srcsetList, SIZES } from './helpers.mjs';
import { layout } from './layout.mjs';

// A lighter copy of a film for phones (the same full frame, smaller), served first to small screens when "<name>-phone.mp4" sits beside it.
const phoneFilm = (src) => {
  const phone = String(src || '').replace(/\.mp4$/i, '-phone.mp4');
  return phone !== src && assetExists(phone) ? `<source src="${esc(phone)}" type="video/mp4" media="(max-width: 40rem)">\n        ` : '';
};
import { icon } from './icons.mjs';
import { concertRow, archiveRow, coverPrint, photo, videoCard, railControls, albumCover, albumCredit, upcoming, past } from './parts.mjs';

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

/** The album's listen and buy buttons, each only when its address is real; nothing when neither is. */
function albumActions(a) {
  const links = [
    ifReal(a.listen_url, `<a class="btn" href="${esc(a.listen_url)}" target="_blank" rel="noopener">${esc(a.listen_label)}</a>`),
    ifReal(a.buy_url, `<a class="link" href="${esc(a.buy_url)}" target="_blank" rel="noopener">${esc(a.buy_label)}</a>`),
  ].filter(Boolean);
  return links.length ? `<p class="actions">
          ${links.join('\n          ')}
        </p>` : '';
}

// ---------------------------------------------------------------- home
// The landing page, one idea per section in the rhythm of a full-bleed picture, then a calm text section:
// the portrait, a short biography as a text section, the film edge to edge, Silver Skies with its album facts,
// a row of videos, the schedule band, and a contact block that ends the page (no sitemap footer).
// Every section has one primary action at most.
export function home(ctx) {
  const { site, home: h, album: a, concerts: c, videos: v, contact: k } = ctx;
  const hero = site.hero;
  const next = upcoming(c.concerts, ctx.today);
  const nextRows = [...c.concerts].sort((x, y) => x.date.localeCompare(y.date)).map((x) => nextConcert(x, ctx.today)).join('\n          ');
  const clips = v.videos.slice(0, HOME_VIDEOS);
  // one primary button (listen on the platforms), the album page as a quieter text link beside it
  const albumAction = realUrl(a.listen_url)
    ? `<a class="btn" href="${esc(a.listen_url)}" target="_blank" rel="noopener">${esc(h.album_listen_label)}</a>
          <a class="link" href="album.html">${esc(label(h.album_link_label))}</a>`
    : `<a class="btn" href="album.html">${esc(label(h.album_link_label))}</a>`;
  const repertoire = dotParts(a.repertoire_summary);
  // the label, the catalogue number and the release date, in one plain line as on the album page
  const issue = [a.label, a.catalogue_number].filter(Boolean).map(esc).join(', ');
  const released = a.release_date ? `${issue ? ', released' : 'Released'} ${esc(longDate(a.release_date))}` : '';
  const socials = (site.socials || []).filter((l) => realUrl(l.url));

  const main = `
  <section class="hero" aria-label="${esc(site.name)}">
    <figure class="hero__photo" data-hero-photo>
      <img src="${esc(hero.image)}"${srcset(hero.image, SIZES.bleed)}${dims(hero.image)} alt="${esc(hero.alt)}" fetchpriority="high" decoding="async">
    </figure>
    <div class="container hero__inner">
      <h1 class="hero__name" data-split="hero">${esc(hero.title)}</h1>
      ${hero.subtitle ? `<p class="hero__line" data-hero-aside>${esc(hero.subtitle)}</p>` : ''}
    </div>
  </section>

  <section class="intro" aria-labelledby="home-bio">
    <div class="container intro__grid">
      <h2 id="home-bio" data-split>${esc(ctx.biography.eyebrow)}</h2>
      <div class="intro__text">
        <p class="intro__lede" data-rise>${esc(h.intro_lead)}</p>
        ${h.intro_continued ? `<p class="intro__more" data-rise>${esc(h.intro_continued)}</p>` : ''}
        <p class="intro__act" data-rise><a class="link" href="biography.html">${esc(label(h.intro_link_label))}</a></p>
      </div>
    </div>
  </section>

  <section class="reel" aria-label="${esc(h.listen_label)}">
    <figure class="film film--bleed" data-loop>
      <video class="film__video" muted loop playsinline preload="none" poster="${esc(h.listen_poster)}" width="1280" height="536" aria-hidden="true" data-autoplay>
        ${phoneFilm(h.listen_video)}<source src="${esc(h.listen_video)}" type="video/mp4">
      </video>
      <button class="icon-btn icon-btn--on-film" type="button" data-loop-toggle aria-label="Pause the film">${icon.pause(20)}${icon.play(20)}</button>
    </figure>
  </section>

  <section class="release" aria-labelledby="home-album">
    <div class="container release__grid">
      <figure class="release__cover" data-rise>
        <img src="${esc(a.cover)}"${srcset(a.cover, SIZES.homeCover)}${dims(a.cover, { w: 900, h: 900 })} alt="${esc(a.cover_alt)}" loading="lazy" decoding="async">
      </figure>
      <div class="release__text">
        <h2 id="home-album" data-split>${esc(a.title)}</h2>
        <p class="release__note" data-rise>${esc(h.album_label)}</p>
        <div class="release__body" data-rise>
          ${a.artists ? `<p class="release__artists">${esc(a.artists)}</p>` : ''}
          ${a.pitch ? `<p class="release__pitch">${esc(a.pitch)}</p>` : ''}
          ${repertoire.length ? `<ul class="plain-list release__works">
            ${repertoire.map((x) => `<li>${esc(x)}</li>`).join('\n            ')}
          </ul>` : ''}
          ${issue || released ? `<p class="release__facts">${issue}${released}</p>` : ''}
        </div>
        <p class="actions release__act" data-rise>
          ${albumAction}
        </p>
      </div>
    </div>
  </section>

  ${clips.length ? `<section class="watch-row" aria-labelledby="home-listen">
    <div class="container watch-row__head">
      <h2 id="home-listen" data-split>${esc(h.listen_label)}</h2>
      ${railControls('home-films', 'videos')}
    </div>
    <ul class="rail rail--home" id="home-films" tabindex="0" aria-label="${esc(h.listen_label)}" data-rail data-rise>
        ${clips.map((x) => videoCard(x, { sub: false })).join('\n        ')}
    </ul>
    <div class="container"><p class="watch-row__act"><a class="btn" href="listen.html">${esc(label(h.listen_button_label))}</a></p></div>
  </section>` : ''}

  <section class="band" aria-labelledby="home-schedule" data-concert-scope>
    <div class="container band__grid">
      <h2 id="home-schedule" data-split>${esc(h.schedule_label)}</h2>
      <div class="band__body" data-rise>
        <ul class="band__next" id="concert-list-home" data-limit="1"${next.length ? '' : ' hidden'}>
          ${nextRows}
        </ul>
        <p class="band__empty" data-concert-empty${next.length ? ' hidden' : ''}>${esc(h.schedule_empty)}</p>
        <p class="band__act"><a class="btn" href="schedule.html">${esc(label(h.schedule_link_label))}</a></p>
      </div>
    </div>
  </section>

  <section class="ending" aria-labelledby="home-contact">
    <div class="container ending__grid">
      <div class="ending__text">
        <h2 id="home-contact" data-split>${esc(k.heading)}</h2>
        <p class="ending__email" data-rise><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
        ${socials.length ? `<ul class="ending__links" data-rise>
          ${socials.map((l) => `<li><a class="link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('\n          ')}
        </ul>` : ''}
      </div>
    </div>
  </section>
`;
  // The portrait is the largest paint: the browser starts it from the head, with the same srcset and sizes as the <img>.
  const heroSet = srcsetList(hero.image);
  const head = hero.image ? `<link rel="preload" as="image" href="${esc(hero.image)}"${heroSet ? ` imagesrcset="${heroSet}" imagesizes="${SIZES.bleed}"` : ''} fetchpriority="high">\n` : '';
  return layout(ctx, 'home', { main, head, bodyClass: 'has-hero', footer: 'legal' });
}

/** How many videos the home row shows, from the top of content/videos.json (Megan orders them in the admin). */
const HOME_VIDEOS = 6;

/**
 * One concert for the home schedule band: the date, the title and the venue, no button of its own
 * (the band's one action is the schedule). main.js shows the first one dated today or later.
 */
function nextConcert(x, today) {
  const { day, month, year } = parts(x.date);
  return `<li class="band__gig" data-concert-date="${esc(x.date)}"${x.date >= today ? '' : ' hidden'}>
            <time class="band__date" datetime="${esc(x.date)}"><span class="band__day num">${Number(day)}</span><span class="band__month">${month} ${year}</span></time>
            <span class="band__what"><span class="band__title">${esc(x.title)}</span><span class="band__venue">${esc(x.venue)}</span></span>
          </li>`;
}

// ---------------------------------------------------------------- album
export function album(ctx) {
  const a = ctx.album;
  const platforms = (a.streaming || []).filter((s) => realUrl(s.url));
  const main = `
  <section class="record" aria-label="${esc(a.eyebrow)}">
    <div class="container record__grid">
      <div class="record__art">
        ${coverPrint(a, { eager: true, caption: esc(a.eyebrow) })}
      </div>
      <div class="record__meta">
        <h1 data-split>${esc(a.title)}</h1>
        <p class="lead record__lead" data-rise>${esc(a.artists)}<span class="record__label">${esc(a.label)}, released ${esc(longDate(a.release_date))}</span></p>
        ${albumActions(a)}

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
          ${platforms.length ? `<ul class="platforms" aria-label="Listen on streaming platforms">
            ${platforms.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)}</a></li>`).join('\n            ')}
          </ul>` : ''}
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
  const html = md(b.body);
  // One section: the portrait alone in the left column, the whole biography in the right,
  // so the text runs on from the heading instead of waiting below the portrait. The heading, the line and
  // the button are the page's opening (a <header>), the biography text follows it in the same column.
  const main = `
  <section class="bio" aria-label="${esc(b.eyebrow)}">
    <div class="container bio__grid">
      <div class="bio__art">
        <figure class="print print--portrait">
          <div class="print__mat stock">
            <img src="${esc(b.portrait)}"${srcset(b.portrait, SIZES.portrait)}${dims(b.portrait)} alt="${esc(b.portrait_alt)}" fetchpriority="high" decoding="async">
          </div>
          ${b.portrait_credit ? `<figcaption class="caption">${esc(b.portrait_credit)}</figcaption>` : ''}
        </figure>
      </div>
      <div class="bio__text">
        <header class="bio__head">
          <h1 data-split>${esc(b.heading)}</h1>
          ${b.subheading ? `<p class="lead" data-rise>${esc(b.subheading)}</p>` : ''}
          <p class="actions" data-rise><a class="btn" href="contact.html">${esc(b.cta_label)}</a></p>
        </header>
        <div class="prose dropcap bio__body" data-rise>
          ${html}
        </div>
      </div>
    </div>
  </section>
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
  const streams = (r.streaming_links || []).filter((s) => realUrl(s.url));
  // Clips whose file is not in the repo yet are left out (no row without a play button); with none,
  // the whole audio section and audio.js are left out. They come back once the files are added.
  const playable = (r.audio || []).filter((x) => assetExists(x.file));
  const extra = streams.length
    ? `<ul class="inline-links" aria-label="Listen elsewhere">${streams.map((s) => `<li><a href="${esc(s.url)}"${out(s.url)}>${esc(s.label)}</a></li>`).join('')}</ul>`
    : '';
  const main = `${opening({ heading: r.listen.heading, introHtml: mdi(r.listen.intro), extra, name: r.listen.eyebrow })}

${playable.length ? `
  <section class="audio" aria-label="${esc(r.audio_eyebrow)}">
    <div class="container audio__grid">
      <div class="audio__head">
        <h2 data-split>${esc(r.audio_heading)}</h2>
        <p>${esc(r.audio_intro)}</p>
      </div>
      <ol class="tracks tracks--audio ruled">
        ${playable.map((x) => `<li data-row data-audio>
          <button class="icon-btn" type="button" data-audio-play aria-label="Play ${esc(x.title)}">${icon.play(20)}${icon.pause(20)}</button>
          <span class="tracks__title">${esc(x.title)}</span>
          <span class="tracks__composer">${esc(x.detail)}</span>
          <audio preload="none" src="${esc(x.file)}"></audio>
        </li>`).join('\n        ')}
      </ol>
      ${r.audio_footnote && playable.length < r.audio.length ? `<p class="audio__note caption">${esc(r.audio_footnote)}</p>` : ''}
    </div>
  </section>
` : ''}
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
  return layout(ctx, 'listen', { main, scripts: playable.length ? ['assets/js/audio.js'] : [] });
}

// ---------------------------------------------------------------- discography
export function discography(ctx) {
  const r = ctx.recordings, d = r.discography_page, a = ctx.album;
  const main = `${opening({ heading: d.heading, intro: d.intro, name: d.eyebrow })}

  <section class="solo" aria-label="${esc(d.solo_heading)}">
    <div class="container solo__grid">
      ${coverPrint(a, { caption: esc(d.solo_heading), sizes: SIZES.soloPrint })}
      <div class="solo__text">
        <h2 data-split>${esc(a.title)}</h2>
        <p class="lead">${esc(a.artists)}</p>
        <ul class="plain-list">
          ${dotParts(a.repertoire_summary).map((x) => `<li>${esc(x)}</li>`).join('\n          ')}
        </ul>
        <p class="caption">${lines(d.solo_eyebrow)}</p>
        ${albumActions(a)}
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
        ${r.orchestral.map((x) => {
          const [open, close] = realUrl(x.url) ? [`<a class="index__row" href="${esc(x.url)}" target="_blank" rel="noopener">`, '</a>'] : ['<div class="index__row">', '</div>'];
          return `<li data-row>
          ${open}
            <img src="${esc(x.cover)}"${srcset(x.cover, SIZES.index)} width="300" height="300" alt="" loading="lazy" decoding="async">
            <span class="index__title">${esc(x.title)}</span>
            <span class="index__sub">${esc(albumCredit(x, r.orchestral_credit))}</span>
          ${close}
        </li>`;
        }).join('\n        ')}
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
              <img src="${esc(im.src)}"${srcset(im.src, SIZES.hang)}${dims(im.src)} alt="${esc(im.alt)}" ${i < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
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
  <img data-lightbox-img src="${esc(g.images[0]?.src || '')}"${dims(g.images[0]?.src)} alt="" loading="lazy" decoding="async">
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
  const elsewhere = (c.elsewhere || []).filter((l) => realUrl(l.url));
  // A placeholder delivery address (# or empty) means none: the form opens the visitor's email app.
  const endpoint = realUrl(c.form_endpoint) ? c.form_endpoint : '';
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
          ${elsewhere.length ? `<div><dt>${esc(c.elsewhere_label)}</dt><dd><ul class="inline-links">${elsewhere.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('')}</ul></dd></div>` : ''}
        </dl>
        ${c.note ? `<p class="caption">${esc(c.note)}</p>` : ''}
      </div>

      <form class="letterpress stock" data-rise data-form data-endpoint="${esc(endpoint)}" data-mailto="${esc(s.email)}" novalidate aria-label="Contact form">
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
  // Data for video.js, as a JSON data block (type="application/json" is never run, so the
  // Content-Security-Policy needs no hash for it and Megan's edits never change the policy).
  // "<" is escaped so no field can close the script tag.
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

<script type="application/json" id="meg-videos">${data}</script>
`;
  return layout(ctx, 'video', { main, scripts: ['assets/js/video.js'] });
}
