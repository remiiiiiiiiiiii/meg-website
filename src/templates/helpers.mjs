// Small helpers shared by every template.
// The same copy of marked that admin/rules.js checks Markdown with, so both read a text the same way.
import { Marked } from '../../admin/vendor/marked.esm.js';
import { safeHref } from '../../admin/rules.js';
import { WIDTHS } from '../../scripts/images.mjs';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape plain text for HTML text or attribute values. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
// Like esc, but an & that starts a character reference (&amp; &#39; &eacute;) is kept, as marked does for text.
const escText = (s) => String(s).replace(/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, (c) => ESC[c]);

// Markdown from content never reaches the page as raw HTML: HTML in the text is shown as text,
// plain text is always escaped (marked passes text through unescaped after an inline <pre>, <code>,
// <kbd> or <script>, so the text renderer is replaced too), links keep only http, https, mailto, tel and relative addresses (admin/rules.js safeHref, the same
// rule the admin preview uses), and the address is fully escaped so the browser reads exactly what
// was checked. Markdown images are shown as their description only (the photo fields hold pictures).
const marked = new Marked({
  renderer: {
    html({ text, block }) {
      return block ? `<p>${esc(text.trim())}</p>\n` : esc(text);
    },
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const safe = safeHref(href);
      if (!safe || safe === '#') return text; // a bare # goes nowhere: keep the words only
      return `<a href="${esc(safe)}"${title ? ` title="${esc(title)}"` : ''}>${text}</a>`;
    },
    image({ text }) {
      return esc(text);
    },
    // Text that marked left raw (`escaped` is set after an inline <pre>, <code>, <kbd> or <script>) is
    // escaped here the way marked escapes all other text, so &amp; and &#39; still read as & and '.
    // Every other text token goes to marked's own text renderer (return false).
    text(t) {
      return !t.tokens && t.escaped ? escText(t.text) : false;
    },
  },
});
/** Markdown block (paragraphs, lists) to HTML. */
export const md = (s) => marked.parse(String(s ?? '').trim());
/** Markdown inline (one line, no wrapping <p>) to HTML. */
export const mdi = (s) => marked.parseInline(String(s ?? '').trim());

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/** '2026-06-12' -> { day: '12', month: 'Jun', year: '2026' } */
export function parts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { day: String(d).padStart(2, '0'), month: MONTHS[m - 1], year: String(y) };
}
/** '2026-05-29' -> 'May 29, 2026' */
export function longDate(iso) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}
/** Add ' rel="noopener"' (and target for new tab when asked) to external links. */
export const ext = (url) => (/^https?:/.test(url) ? ' rel="noopener"' : '');
export const isHttp = (url) => /^https?:/.test(url);

/** A label from content without a trailing arrow (the design never glues arrows to link text). */
export const label = (s) => String(s ?? '').replace(/\s*[→←›»]\s*$/u, '').trim();
/** Split a content string joined with middle dots into its parts. */
export const dotParts = (s) => String(s ?? '').split(/\s+·\s+/).map((x) => x.trim()).filter(Boolean);
/** Escaped parts of a dot-joined string, one per line. */
export const lines = (s) => dotParts(s).map(esc).join('<br>');
/** ' target="_blank" rel="noopener"' for an outside address, '' for a page of this site. */
export const out = (url) => (/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : '');
/** A real link: not empty and not a bare '#'. Placeholder links are left out of the site until they are filled in. */
export const realUrl = (url) => typeof url === 'string' && url.trim() !== '' && url.trim() !== '#';
/** The given link markup when the address is real, otherwise ''. */
export const ifReal = (url, html) => (realUrl(url) ? html : '');

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** True when a site-relative asset (assets/...) exists in the repo, so the build can skip a missing file. */
export const assetExists = (rel) => Boolean(rel) && !/^https?:/.test(rel) && fs.existsSync(path.join(ROOT, rel));
/** Pixel size of a local JPEG/PNG/WebP, read from its header, for width and height attributes. Null when unknown. */
export function imageSize(rel) {
  if (!assetExists(rel)) return null;
  const b = fs.readFileSync(path.join(ROOT, rel));
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return { w: 1 + (n & 0x3fff), h: 1 + ((n >> 14) & 0x3fff) }; }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}
/** width/height attributes for an image, or the given fallback size. */
export function dims(rel, fallback = { w: 1200, h: 800 }) {
  const s = imageSize(rel) || fallback;
  return ` width="${s.w}" height="${s.h}"`;
}

// ---- responsive images (scripts/images.mjs makes the WebP copies at build time)
// The build renders every page twice: the first pass records which photos are asked for and at which widths, the
// second fills in srcset from the copies that were made. With no copies (sharp missing, a remote cover, a photo
// that is not in the repo) srcset() returns '' and the <img> keeps its plain src.
const imageAsks = new Map();
let imageCopies = new Map();
/** Photos asked for so far: Map of 'assets/img/...' -> widths. */
export const imageRequests = () => imageAsks;
/** Give the templates the copies the build made: Map of 'assets/img/...' -> [{ w, url }]. */
export function setImageVariants(map) { imageCopies = map || new Map(); }
/** The srcset value for a local photo ('a-480.h.webp 480w, ...'), or '' when there are no copies. */
export function srcsetList(rel, { widths = WIDTHS } = {}) {
  if (!rel || /^https?:/.test(rel)) return '';
  const asked = imageAsks.get(rel) || [];
  imageAsks.set(rel, [...new Set([...asked, ...widths])].sort((a, b) => a - b));
  const list = imageCopies.get(rel);
  return list && list.length ? list.map((v) => `${esc(v.url)} ${v.w}w`).join(', ') : '';
}
/**
 * ' srcset="..." sizes="..."' for a local photo, or '' when there are no copies.
 * sizes is the width the photo takes in the layout at each screen width (DESIGN.md, Images).
 */
export function srcset(rel, sizes, opts) {
  const list = srcsetList(rel, opts);
  return list ? ` srcset="${list}" sizes="${esc(sizes)}"` : '';
}
// The width each kind of photo takes on the page, for sizes. The gutters are 64px, 24px under 60rem and 16px
// under 40rem; the container stops at 1440px. Keep these in step with styles.css when a layout changes.
export const SIZES = {
  bleed: '100vw', // the home portrait, edge to edge
  homeCover: '(max-width: 40rem) calc(100vw - 32px), (max-width: 60rem) 28rem, (max-width: 90rem) calc(50vw - 80px), 640px', // Silver Skies on home, columns 1 to 6
  albumPrint: '(max-width: 60rem) min(28rem, calc(100vw - 112px)), (max-width: 90rem) calc(50vw - 144px), 576px', // the matted cover on /album, columns 1 to 6
  soloPrint: '(max-width: 60rem) calc(100vw - 112px), (max-width: 90rem) calc(42vw - 152px), 464px', // the matted cover on /discography, columns 1 to 5
  portrait: '(max-width: 60rem) min(28rem, calc(100vw - 112px)), (max-width: 90rem) calc(33vw - 132px), 352px', // the matted portrait on /biography, columns 1 to 4
  aside: '(max-width: 40rem) calc(100vw - 32px), (max-width: 60rem) calc(100vw - 48px), (max-width: 90rem) calc(42vw - 75px), 528px', // the photograph beside an opening, columns 8 to 12
  hang: '(max-width: 22.5rem) calc(50vw - 24px), (max-width: 40rem) calc(33vw - 21px), (max-width: 60rem) calc(33vw - 37px), (max-width: 90rem) calc(25vw - 56px), 304px', // the gallery columns
  sleeve: '(max-width: 60rem) max(9rem, 38vw), max(11rem, 14vw)', // album sleeves in a rail
  index: '64px', // the small covers in the orchestral list
  mouse: '72px', // the flute mouse on the footer line
};
