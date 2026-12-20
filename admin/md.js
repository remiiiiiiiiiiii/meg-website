// Tiny Markdown preview for the admin: paragraphs, line breaks, ## headings, "- " lists,
// **bold**, *italic*, [text](address). Everything is escaped first, so it is safe to put in innerHTML.
// It follows the same rules as the site's own renderer (src/templates/helpers.mjs): HTML in the text
// shows as text, a link is kept only when safeHref() allows its address, and a Markdown picture shows
// as its description. The site stays the final word on layout.
import { safeHref, isLink } from './rules.js';

export { safeHref, isLink };

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const UNESC = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (m) => UNESC[m]);

export function inline(text) {
  let out = esc(text);
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt) => alt);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) => {
    const h = safeHref(unesc(href));
    return h ? `<a href="${esc(h)}" target="_blank" rel="noopener">${label}</a>` : label;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return out;
}

export function render(src, { inlineOnly = false } = {}) {
  const text = String(src ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  if (inlineOnly) return inline(text.replace(/\n+/g, ' '));
  return text
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.split('\n');
      if (lines.every((l) => /^\s*[-*] /.test(l))) {
        return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*] /, ''))}</li>`).join('')}</ul>`;
      }
      const h = block.match(/^(#{1,4})\s+(.*)$/);
      if (h && lines.length === 1) return `<h4>${inline(h[2])}</h4>`;
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}

// Toolbar helpers: each returns { value, start, end } for the text box.
export function wrap(value, start, end, mark, placeholder) {
  const chosen = value.slice(start, end) || placeholder;
  const next = value.slice(0, start) + mark + chosen + mark + value.slice(end);
  return { value: next, start: start + mark.length, end: start + mark.length + chosen.length };
}

export function link(value, start, end, href) {
  const chosen = value.slice(start, end) || 'link text';
  const piece = `[${chosen}](${href})`;
  return { value: value.slice(0, start) + piece + value.slice(end), start: start + 1, end: start + 1 + chosen.length };
}
