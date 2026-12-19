// Small helpers shared by every template.
import { marked } from 'marked';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape plain text for HTML text or attribute values. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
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
