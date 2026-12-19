// Fragments used on more than one page.
import { esc, mdi, parts, ext } from './helpers.mjs';

const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';

export const venueLine = (c) => [c.venue, c.details].filter(Boolean).join(' · ');
export const upcoming = (concerts, today) =>
  concerts.filter((c) => c.date >= today).sort((a, b) => a.date.localeCompare(b.date));

/** Home page concert rows. A small script in main.js hides any row whose date has passed. */
export function homeConcerts(concerts, today, emptyText) {
  const list = upcoming(concerts, today);
  const rows = list.map((c) => {
    const { day, month, year } = parts(c.date);
    return `<li class="concert is-revealed" data-concert-date="${esc(c.date)}">
        <div class="concert__date">${day} ${month}<small>${year} · ${esc(c.time)}</small></div>
        <div class="concert__body"><h3>${esc(c.title)}</h3><p>${esc(venueLine(c))}</p></div>
        <a class="concert__cta" href="${esc(c.url)}"${ext(c.url)}>${esc(c.cta)} →</a>
      </li>`;
  });
  rows.push(`<li class="concert is-revealed" data-concert-empty${list.length ? ' style="display:none"' : ''}><p style="color:var(--muted);font-style:italic;">${esc(emptyText)}</p></li>`);
  return rows.join('\n      ');
}

/** Schedule page concert rows (upcoming), plus the closing note. */
export function schedConcerts(concerts, today, c) {
  const list = upcoming(concerts, today);
  const rows = list.map((x) => {
    const { day, month, year } = parts(x.date);
    return `<li class="sched-item is-revealed" data-concert-date="${esc(x.date)}">
        <span class="sched-date">${day} ${month} ${year}</span>
        <div class="sched-body">
          <p class="sched-title">${esc(x.title)}</p>
          <p class="sched-meta">${esc(venueLine(x))} · ${esc(x.time)}</p>
          <a class="sched-link" href="${esc(x.url)}"${ext(x.url)}>${esc(x.cta)}</a>
        </div>
      </li>`;
  });
  rows.push(`<li class="sched-item sched-empty is-revealed" data-concert-more${list.length ? '' : ' style="display:none"'}>${mdi(c.more_dates_message)}</li>`);
  rows.push(`<li class="sched-item sched-empty is-revealed" data-concert-empty${list.length ? ' style="display:none"' : ''}>${esc(c.empty_message)}</li>`);
  return rows.join('\n        ');
}

export function discCard(a, credit, alt) {
  return `<a class="disc-card reveal" href="${esc(a.url)}" target="_blank" rel="noopener">
          <div class="disc-card__cover">
            <img src="${esc(a.cover)}" alt="${esc(alt ?? a.title)}" loading="lazy">
            <div class="disc-card__overlay">${PLAY}</div>
          </div>
          <h3 class="disc-card__title">${esc(a.title)}</h3>
          <span class="disc-card__sub">${esc(credit)}</span>
        </a>`;
}

export function videoCard(v) {
  return `<a class="vc-item" href="video?id=${esc(v.id)}">
        <div class="vc-thumb"><img src="https://img.youtube.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy"><span class="vc-play" aria-hidden="true">${PLAY}</span></div>
        <p class="vc-title"><em>${esc(v.card_title)}</em></p>
        <p class="vc-sub">${esc(v.card_subtitle)}</p>
      </a>`;
}

export const carouselControls = `<div class="vc-controls" aria-label="Video carousel controls">
          <button class="vc-btn" data-vc-prev aria-label="Previous">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button class="vc-btn" data-vc-next aria-label="Next">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        </div>`;
