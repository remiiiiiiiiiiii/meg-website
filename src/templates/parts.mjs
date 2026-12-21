// Fragments used on more than one page.
import { esc, mdi, parts, label, lines, out, dims, realUrl, srcset, SIZES } from './helpers.mjs';
import { icon } from './icons.mjs';

const MONTHS_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/** Concerts on or after today, soonest first. */
export const upcoming = (concerts, today) =>
  concerts.filter((c) => c.date >= today).sort((a, b) => a.date.localeCompare(b.date));

/** Concerts before today, latest first. */
export const past = (concerts, today) =>
  concerts.filter((c) => c.date < today).sort((a, b) => b.date.localeCompare(a.date));

/**
 * Every concert as a row, in two lists the page script keeps honest:
 * the upcoming list shows rows dated today or later, the past list the rest.
 * The build sets the right state for its own date, so the page is correct with scripting off.
 */
export function concertRow(c, today, mode) {
  const { day, month, year } = parts(c.date);
  const isUpcoming = c.date >= today;
  const hidden = mode === 'upcoming' ? !isUpcoming : isUpcoming;
  const cta = mode === 'upcoming' && realUrl(c.url)
    ? `<a class="link" href="${esc(c.url)}"${out(c.url)}>${esc(label(c.cta))}</a>`
    : '';
  return `<li class="gig gig--${mode}" data-row data-concert-date="${esc(c.date)}" data-concert-mode="${mode}"${hidden ? ' hidden' : ''}>
          <time class="gig__date" datetime="${esc(c.date)}"><span class="gig__day num">${Number(day)}</span><span class="gig__month">${month} ${year}</span></time>
          <div class="gig__what">
            <h3 class="gig__title">${esc(c.title)}</h3>
            <p class="gig__venue">${esc(c.venue)}${c.details ? `<br><span class="gig__details">${esc(c.details)}</span>` : ''}</p>
          </div>
          <p class="gig__time">${mode === 'upcoming' ? esc(c.time) : ''}</p>
          <div class="gig__act">${cta}</div>
        </li>`;
}

/** Archive entries (free-text dates) as rows of the past list. */
export function archiveRow(x) {
  return `<li class="gig gig--past gig--archive" data-row>
          <p class="gig__date"><span class="gig__month">${esc(x.date_text)}</span></p>
          <div class="gig__what">
            <h3 class="gig__title">${esc(x.title)}</h3>
            <p class="gig__venue">${lines(x.venue)}</p>
          </div>
          <p class="gig__time"></p>
          <div class="gig__act">${realUrl(x.url) ? `<a class="link" href="${esc(x.url)}"${out(x.url)}>${esc(label(x.cta))}</a>` : ''}</div>
        </li>`;
}

/** The album cover as a matted print on cotton stock, the edition pencilled beneath. */
export function coverPrint(a, { eager = false, caption = '', sizes = SIZES.albumPrint } = {}) {
  return `<figure class="print">
          <div class="print__mat stock">
            <img src="${esc(a.cover)}"${srcset(a.cover, sizes)}${dims(a.cover, { w: 900, h: 900 })} alt="${esc(a.cover_alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
            <p class="print__edition"><span class="print__run">${esc(a.catalogue_number)}</span><span>${esc(a.label)}</span></p>
          </div>
          ${caption ? `<figcaption class="caption">${caption}</figcaption>` : ''}
        </figure>`;
}

/**
 * A photograph in the theme's frame, still: nothing moves with the scroll.
 * Photographs show their true colours: no filter, overlay, tint or blend on any of them.
 */
export function photo(src, alt, { cls = '', eager = false, pos = '', sizes = SIZES.aside } = {}) {
  return `<figure class="photo ${cls}">
          <img src="${esc(src)}"${srcset(src, sizes)}${dims(src)} alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${pos ? ` style="object-position:${pos}"` : ''}>
        </figure>`;
}

/** A video as a card: the still, the title and, unless sub is false (the home row), the subtitle. */
export function videoCard(v, { sub = true } = {}) {
  return `<li class="clip">
          <a class="clip__link" href="video?id=${esc(v.id)}">
            <span class="clip__thumb"><img src="https://img.youtube.com/vi/${esc(v.id)}/hqdefault.jpg" width="480" height="360" alt="" loading="lazy" decoding="async"><span class="clip__play">${icon.play(20)}</span></span>
            <span class="clip__title">${esc(v.card_title)}</span>
${sub ? `
            <span class="clip__sub">${lines(v.card_subtitle)}</span>` : ''}
          </a>
        </li>`;
}

/** Previous and next buttons for a rail; the rail scrolls by touch and keys without them. */
export const railControls = (id, name) => `<div class="rail-ctl" data-rail-ctl="${id}">
          <button class="icon-btn" type="button" data-rail-prev aria-label="Previous ${esc(name)}">${icon.chevronLeft(20)}</button>
          <button class="icon-btn" type="button" data-rail-next aria-label="Next ${esc(name)}">${icon.chevronRight(20)}</button>
        </div>`;

/** The orchestra named under an album: its own credit, else the line shared by every album. */
export function albumCredit(x, fallback) {
  return (x.credit || '').trim() || fallback || '';
}

/** An album cover; it links out only when its address is real (not # or empty). */
export function albumCover(x, credit) {
  const [open, close] = realUrl(x.url)
    ? [`<a class="sleeve__link" href="${esc(x.url)}" target="_blank" rel="noopener">`, '</a>']
    : ['<div class="sleeve__link">', '</div>'];
  return `<li class="sleeve">
          ${open}
            <img src="${esc(x.cover)}"${srcset(x.cover, SIZES.sleeve)} width="300" height="300" alt="" loading="lazy" decoding="async">
            <span class="sleeve__title">${esc(x.title)}</span>
            <span class="sleeve__sub">${esc(albumCredit(x, credit))}</span>
          ${close}
        </li>`;
}

export { MONTHS_LONG, mdi };
